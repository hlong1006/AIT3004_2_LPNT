import { useEffect, useMemo, useRef, useState } from "react";

function buildWsUrl() {
  const override = import.meta.env.VITE_WS_RECOGNITION_URL;
  if (override) {
    return override;
  }

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/recognize`;
}

export default function CameraStream({ fps = 5, onRecognition }) {
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const captureCanvasRef = useRef(document.createElement("canvas"));
  const socketRef = useRef(null);
  const timerRef = useRef(null);
  const isSendingRef = useRef(false);

  const FRAME_INTERVAL_MS = 2000;

  const [status, setStatus] = useState("Dang khoi dong camera...");
  const wsUrl = useMemo(() => buildWsUrl(), []);

  useEffect(() => {
    let localStream;

    const init = async () => {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: "user" },
          audio: false,
        });
        if (!videoRef.current) {
          return;
        }

        videoRef.current.srcObject = localStream;
        await videoRef.current.play();
        setStatus("Camera da ket noi");
        connectSocket();
      } catch (error) {
        setStatus("Khong the truy cap webcam");
      }
    };

    const connectSocket = () => {
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        setStatus("WebSocket da ket noi");
        startCaptureLoop();
      };

      socket.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        drawOverlay(payload.faces || []);
        onRecognition?.(payload);
        isSendingRef.current = false;
      };

      socket.onerror = () => {
        setStatus("WebSocket gap loi");
      };

      socket.onclose = () => {
        stopCaptureLoop();
      };
    };

    const startCaptureLoop = () => {
      const intervalMs = FRAME_INTERVAL_MS;
      timerRef.current = window.setInterval(() => {
        sendCurrentFrame();
      }, intervalMs);
    };

    init();

    return () => {
      stopCaptureLoop();
      socketRef.current?.close();
      localStream?.getTracks().forEach((track) => track.stop());
    };
  }, [fps, onRecognition, wsUrl]);

  function stopCaptureLoop() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function sendCurrentFrame() {
    const video = videoRef.current;
    const socket = socketRef.current;
    const captureCanvas = captureCanvasRef.current;

    if (!video || !socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }
    if (video.videoWidth === 0 || video.videoHeight === 0 || isSendingRef.current) {
      return;
    }

    captureCanvas.width = video.videoWidth;
    captureCanvas.height = video.videoHeight;
    const ctx = captureCanvas.getContext("2d");
    ctx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);

    const frame = captureCanvas.toDataURL("image/jpeg", 0.7);
    socket.send(JSON.stringify({ frame }));
    isSendingRef.current = true;
  }

  function drawOverlay(faces) {
    const canvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) {
      return;
    }

    canvas.width = video.clientWidth;
    canvas.height = video.clientHeight;

    const scaleX = canvas.width / video.videoWidth;
    const scaleY = canvas.height / video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    faces.forEach((face) => {
      const color = face.name && face.name !== "Unknown" ? "#26c281" : "#e74c3c";
      const x = face.x * scaleX;
      const y = face.y * scaleY;
      const w = face.w * scaleX;
      const h = face.h * scaleY;

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = color;
      ctx.font = "16px Arial";
      const label = `${face.name || "Unknown"} (${((face.confidence || 0) * 100).toFixed(1)}%)`;
      ctx.fillText(label, x, Math.max(18, y - 8));
    });
  }

  return (
    <>
      <div className="status-badge">{status}</div>
      <div className="video-stage">
        <video ref={videoRef} className="video-layer" muted playsInline />
        <canvas ref={overlayCanvasRef} className="overlay-layer" />
      </div>
    </>
  );
}