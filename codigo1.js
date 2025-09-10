import { useRef, useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import { getStorage, ref, uploadString, getDownloadURL } from "firebase/storage";

// 🔹 Configura tu Firebase (usa tus propias keys)
const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_DOMINIO.firebaseapp.com",
  projectId: "TU_PROYECTO",
  storageBucket: "TU_BUCKET.appspot.com",
  messagingSenderId: "ID",
  appId: "APP_ID"
};
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);

export default function PhotoBooth() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [background, setBackground] = useState("color"); // color | image
  const [bgColor, setBgColor] = useState("pink");
  const [bgImage, setBgImage] = useState(null);
  const [stickers, setStickers] = useState([]);
  const [photoUrl, setPhotoUrl] = useState(null);

  // Iniciar cámara
  useEffect(() => {
    const startCamera = async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    };
    startCamera();
  }, []);

  // Agregar sticker
  const addSticker = (emoji) => {
    setStickers([...stickers, { emoji, x: 100, y: 100 }]);
  };

  // Mover sticker
  const moveSticker = (index, x, y) => {
    const updated = [...stickers];
    updated[index] = { ...updated[index], x, y };
    setStickers(updated);
  };

  // Capturar foto
  const takePhoto = async () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    // Fondo
    if (background === "color") {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (background === "image" && bgImage) {
      const img = new Image();
      img.src = bgImage;
      await new Promise((res) => (img.onload = res));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    // Cámara
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

    // Stickers
    stickers.forEach((s) => {
      ctx.font = "40px Arial";
      ctx.fillText(s.emoji, s.x, s.y);
    });

    // Guardar local
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = "mi_foto.png";
    link.href = dataUrl;
    link.click();

    // Subir a Firebase
    const storageRef = ref(storage, `fotos/${Date.now()}.png`);
    await uploadString(storageRef, dataUrl, "data_url");
    const url = await getDownloadURL(storageRef);
    setPhotoUrl(url);
  };

  // Compartir
  const sharePhoto = () => {
    if (navigator.share && photoUrl) {
      navigator.share({
        title: "Mi foto del photobooth 🎉",
        text: "Mira mi foto personalizada",
        url: photoUrl,
      });
    } else {
      alert("Tu navegador no soporta la API de compartir");
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 p-6">
      {/* Vista previa */}
      <div className="relative w-80 h-60 rounded-xl overflow-hidden">
        {background === "color" && (
          <div className={`absolute inset-0 bg-${bgColor}-200`} />
        )}
        {background === "image" && bgImage && (
          <img src={bgImage} alt="fondo" className="absolute inset-0 w-full h-full object-cover" />
        )}
        <video ref={videoRef} autoPlay className="absolute inset-0 w-full h-full object-cover" />
        {stickers.map((s, i) => (
          <span
            key={i}
            style={{ left: s.x, top: s.y, position: "absolute", cursor: "move" }}
            draggable
            onDragEnd={(e) => moveSticker(i, e.pageX - 200, e.pageY - 200)}
          >
            {s.emoji}
          </span>
        ))}
      </div>

      {/* Controles de fondo */}
      <div className="flex gap-2">
        <button onClick={() => { setBackground("color"); setBgColor("pink"); }} className="w-8 h-8 rounded-full bg-pink-200" />
        <button onClick={() => { setBackground("color"); setBgColor("blue"); }} className="w-8 h-8 rounded-full bg-blue-200" />
        <button onClick={() => { setBackground("color"); setBgColor("green"); }} className="w-8 h-8 rounded-full bg-green-200" />
        <input type="file" accept="image/*" onChange={(e) => {
          const reader = new FileReader();
          reader.onload = () => {
            setBackground("image");
            setBgImage(reader.result);
          };
          reader.readAsDataURL(e.target.files[0]);
        }} />
      </div>

      {/* Stickers */}
      <div className="flex gap-2">
        <button onClick={() => addSticker("😎")}>😎</button>
        <button onClick={() => addSticker("🎉")}>🎉</button>
        <button onClick={() => addSticker("❤️")}>❤️</button>
      </div>

      {/* Botones */}
      <div className="flex gap-3">
        <button onClick={takePhoto} className="px-6 py-2 bg-indigo-600 text-white rounded-lg shadow-lg">
          📸 Tomar Foto
        </button>
        {photoUrl && (
          <button onClick={sharePhoto} className="px-6 py-2 bg-pink-600 text-white rounded-lg shadow-lg">
            🔗 Compartir
          </button>
        )}
      </div>

      {/* Canvas oculto */}
      <canvas ref={canvasRef} width="640" height="480" className="hidden" />
    </div>
  );
}
