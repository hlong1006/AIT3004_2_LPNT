import { useEffect, useMemo, useRef, useState } from "react";

const FRAME_INTERVAL_MS  = 2000;

function buildWsUrl() {
  const override = import.meta.env.VITE_WS_RECOGNITION_URL;
  if (override) return override;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/recognize`;
}

export default function CameraStream({ fps = 5, onRecognition }) {
  const videoRef        = useRef(null);
  const overlayCanvasRef = useRef(null);
  const captureCanvasRef = useRef(document.createElement("canvas"));
  const socketRef       = useRef(null);
  const timerRef        = useRef(null);
  const isSendingRef    = useRef(false);

  const [status, setStatus] = useState("Đang khởi động camera...");
  const [noFaceInZone, setNoFaceInZone] = useState(false);
  const wsUrl = useMemo(() => buildWsUrl(), []);

  // ── Effect 1: Camera + WebSocket ──
  useEffect(() => {
    let localStream;

    const init = async () => {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: "user" },
          audio: false,
        });
        if (!videoRef.current) return;
        videoRef.current.srcObject = localStream;
        await videoRef.current.play();
        setStatus("Camera đã kết nối");
        connectSocket();
      } catch {
        setStatus("Không thể truy cập webcam");
      }
    };

    const connectSocket = () => {
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;
      socket.onopen    = () => { setStatus("WebSocket đã kết nối"); startCaptureLoop(); };
      socket.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        setNoFaceInZone(payload.status === "no_face_in_zone");
        drawOverlay(payload.faces || []);
        onRecognition?.(payload);
        isSendingRef.current = false;
      };
      socket.onerror  = () => setStatus("WebSocket gặp lỗi");
      socket.onclose  = () => stopCaptureLoop();
    };

    const startCaptureLoop = () => {
      timerRef.current = window.setInterval(sendCurrentFrame, FRAME_INTERVAL_MS);
    };

    init();

    return () => {
      stopCaptureLoop();
      socketRef.current?.close();
      localStream?.getTracks().forEach((t) => t.stop());
    };
  }, [fps, onRecognition, wsUrl]);

  function stopCaptureLoop() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function sendCurrentFrame() {
    const video  = videoRef.current;
    const socket = socketRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !socket || socket.readyState !== WebSocket.OPEN) return;
    if (video.videoWidth === 0 || video.videoHeight === 0 || isSendingRef.current) return;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    socket.send(JSON.stringify({ frame: canvas.toDataURL("image/jpeg", 0.7) }));
    isSendingRef.current = true;
  }

  function drawOverlay(faces) {
    const canvas = overlayCanvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video) return;
    canvas.width  = video.clientWidth;
    canvas.height = video.clientHeight;
    const scaleX = canvas.width  / video.videoWidth;
    const scaleY = canvas.height / video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    faces.forEach((face) => {
      const color = face.name && face.name !== "Unknown" ? "#10b981" : "#ef4444";
      const x = face.x * scaleX;
      const y = face.y * scaleY;
      const w = face.w * scaleX;
      const h = face.h * scaleY;
      ctx.strokeStyle = color;
      ctx.lineWidth   = 3;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = color;
      ctx.font      = "500 14px Inter, sans-serif";
      ctx.fillText(
        `${face.name || "Unknown"} (${((face.confidence || 0) * 100).toFixed(1)}%)`,
        x,
        Math.max(18, y - 8),
      );
    });
  }

  const badgeClass =
    status.includes("WebSocket đã kết nối")
      ? "badge--connected"
      : status.includes("lỗi") || status.includes("không thể")
        ? "badge--error"
        : "badge--connecting";

  return (
    <>
      <div className={`status-badge ${badgeClass}`}>{status}</div>
      <div className="video-stage">
        <video ref={videoRef} className="video-layer" muted playsInline />
        <canvas ref={overlayCanvasRef} className="overlay-layer" />
        <div className="face-oval-guide" />
        {noFaceInZone && (
          <div className="zone-hint">Vui lòng đưa khuôn mặt vào khung</div>
        )}
      </div>
    </>
  );
}
