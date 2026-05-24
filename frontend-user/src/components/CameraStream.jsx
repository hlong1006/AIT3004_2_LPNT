import { useEffect, useMemo, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

const WASM_CDN  = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const DETECT_INTERVAL_MS = 1000 / 30;
const FRAME_INTERVAL_MS  = 2000;

const MIN_FACE_H = 0.45;
const MAX_FACE_H = 0.72;
const OVAL = { cx: 0.5, cy: 0.5, rx: 0.15, ry: 0.36 };

function buildWsUrl() {
  const override = import.meta.env.VITE_WS_RECOGNITION_URL;
  if (override) return override;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/recognize`;
}

export default function CameraStream({ fps = 5, onRecognition, onFaceStatusChange }) {
  const videoRef         = useRef(null);
  const overlayCanvasRef = useRef(null);
  const captureCanvasRef = useRef(document.createElement("canvas"));
  const socketRef        = useRef(null);
  const timerRef         = useRef(null);
  const isSendingRef     = useRef(false);
  const landmarkerRef    = useRef(null);
  const lastDetectRef    = useRef(0);
  const faceStatusRef    = useRef(null);

  const [status, setStatus]         = useState("Đang khởi động camera...");
  const [faceStatus, setFaceStatus] = useState(null);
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
        drawOverlay(payload.faces || []);
        if (faceStatusRef.current === 'ok') onRecognition?.(payload);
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

  // ── Effect 2: Load MediaPipe FaceLandmarker ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_CDN);
        const lm = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
          outputFacialTransformationMatrixes: false,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        if (cancelled) { lm.close(); return; }
        landmarkerRef.current = lm;
      } catch (_) {}
    })();
    return () => {
      cancelled = true;
      if (landmarkerRef.current) { landmarkerRef.current.close(); landmarkerRef.current = null; }
    };
  }, []);

  // ── Effect 3: Detection RAF loop ──
  useEffect(() => {
    let rafId;
    const loop = () => {
      const video = videoRef.current;
      const lm    = landmarkerRef.current;
      if (video && lm && video.readyState >= 2) {
        const now = performance.now();
        if (now - lastDetectRef.current >= DETECT_INTERVAL_MS) {
          lastDetectRef.current = now;
          try {
            const res = lm.detectForVideo(video, now);
            if (res.faceLandmarks?.length > 0) {
              const lms    = res.faceLandmarks[0];
              const xs     = lms.map(l => Math.min(1, Math.max(0, l.x)));
              const ys     = lms.map(l => Math.min(1, Math.max(0, l.y)));
              const faceCX = (Math.min(...xs) + Math.max(...xs)) / 2;
              const faceCY = (Math.min(...ys) + Math.max(...ys)) / 2;
              const faceH  = Math.max(...ys) - Math.min(...ys);
              const inside = ((faceCX - OVAL.cx) ** 2 / OVAL.rx ** 2
                            + (faceCY - OVAL.cy) ** 2 / OVAL.ry ** 2) <= 1.0;
              let next;
              if      (!inside)            next = 'out';
              else if (faceH < MIN_FACE_H) next = 'small';
              else if (faceH > MAX_FACE_H) next = 'large';
              else                         next = 'ok';
              faceStatusRef.current = next;
              setFaceStatus(next);
            } else {
              faceStatusRef.current = 'lost';
              setFaceStatus('lost');
            }
          } catch (_) {}
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ── Effect 4: Notify parent + clear stale overlay when faceStatus changes ──
  useEffect(() => {
    onFaceStatusChange?.(faceStatus);
    if (faceStatus !== 'ok') {
      const canvas = overlayCanvasRef.current;
      if (canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [faceStatus, onFaceStatusChange]);

  function stopCaptureLoop() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function sendCurrentFrame() {
    if (faceStatusRef.current !== 'ok') return;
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
    if (faceStatusRef.current !== 'ok') {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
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

  const ovalStyle =
    faceStatus === 'lost'
      ? { borderColor: 'rgba(150,150,150,0.5)', boxShadow: 'none' }
      : faceStatus === 'out' || faceStatus === 'small' || faceStatus === 'large'
        ? { borderColor: '#ff6b6b',
            boxShadow: '0 0 18px rgba(255,107,107,0.30), 0 0 6px rgba(255,107,107,0.20)' }
        : {};

  const hintText =
    faceStatus === 'lost'  ? '👁 Không thấy mặt — vui lòng nhìn vào camera'
    : faceStatus === 'out'   ? '📐 Đưa mặt vào khung'
    : faceStatus === 'small' ? '🔍 Lại gần hơn'
    : faceStatus === 'large' ? '↩ Lùi ra xa hơn'
    : null;

  return (
    <>
      <div className={`status-badge ${badgeClass}`}>{status}</div>
      <div className="video-stage">
        <video ref={videoRef} className="video-layer" muted playsInline />
        <canvas ref={overlayCanvasRef} className="overlay-layer" />
        <div className="face-oval-guide" style={ovalStyle} />
        {hintText && (
          <div className="zone-hint">{hintText}</div>
        )}
      </div>
    </>
  );
}
