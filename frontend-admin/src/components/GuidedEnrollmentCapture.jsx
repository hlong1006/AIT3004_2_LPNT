import { useCallback, useEffect, useRef, useState } from 'react';
import FaceGuideOverlay from './FaceGuideOverlay';
import { ENROLLMENT_POSES } from '../utils/faceGuide';

const COUNTDOWN_SEC = 3;
const PREPARE_MS = 2000;
const FLASH_MS = 900;
const BETWEEN_MS = 1400;

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export default function GuidedEnrollmentCapture({ onChange, disabled = false }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const capturesRef = useRef([]);
  const runningRef = useRef(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [poseIndex, setPoseIndex] = useState(0);
  const [phase, setPhase] = useState('intro');
  const [countdown, setCountdown] = useState(0);
  const [flashOk, setFlashOk] = useState(false);
  const [hint, setHint] = useState({ status: 'waiting', text: 'Đang mở camera...' });
  const [captures, setCaptures] = useState([]);
  const [sessionStarted, setSessionStarted] = useState(false);

  const totalSteps = ENROLLMENT_POSES.length;
  const currentPose = ENROLLMENT_POSES[poseIndex];

  const syncFiles = useCallback(
    (items) => {
      capturesRef.current = items;
      onChange?.(items.map((item) => item.file));
    },
    [onChange],
  );

  const captureToFile = useCallback(async (pose) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) {
      return null;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          resolve(
            new File([blob], `enroll_${pose.id}_${Date.now()}.jpg`, { type: 'image/jpeg' }),
          );
        },
        'image/jpeg',
        0.92,
      );
    });
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraReady(true);
        setHint({ status: 'waiting', text: 'Sẵn sàng — bấm "Bắt đầu quét tự động"' });
      } catch {
        setHint({
          status: 'no_face',
          text: 'Không truy cập được camera. Vui lòng cấp quyền webcam.',
        });
      }
    })();

    return () => {
      active = false;
      runningRef.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      capturesRef.current.forEach((c) => URL.revokeObjectURL(c.preview));
    };
  }, []);

  const runStep = async (stepIndex) => {
    if (!runningRef.current) {
      return;
    }

    const pose = ENROLLMENT_POSES[stepIndex];
    setPoseIndex(stepIndex);
    setPhase('prepare');
    setHint({
      status: 'good',
      text: pose.instruction,
    });

    await wait(PREPARE_MS);
    if (!runningRef.current) {
      return;
    }

    setPhase('countdown');
    for (let n = COUNTDOWN_SEC; n >= 1; n -= 1) {
      setCountdown(n);
      setHint({ status: 'good', text: `Giữ yên trong khung oval — ${n}` });
      await wait(1000);
      if (!runningRef.current) {
        return;
      }
    }
    setCountdown(0);

    const file = await captureToFile(pose);
    if (!file) {
      setHint({ status: 'no_face', text: 'Chụp thất bại — bấm "Chụp lại bước này"' });
      setPhase('prepare');
      return;
    }

    const preview = URL.createObjectURL(file);
    const item = {
      id: crypto.randomUUID(),
      file,
      preview,
      label: pose.title,
    };
    const next = [...capturesRef.current, item];
    capturesRef.current = next;
    setCaptures(next);
    syncFiles(next);

    setFlashOk(true);
    setPhase('flash');
    await wait(FLASH_MS);
    setFlashOk(false);

    if (stepIndex + 1 < totalSteps) {
      await wait(BETWEEN_MS);
      await runStep(stepIndex + 1);
      return;
    }

    setPhase('complete');
    setHint({ status: 'good', text: 'Đã quét xong 3 góc — kiểm tra ảnh và bấm Lưu' });
    runningRef.current = false;
  };

  const startSession = () => {
    if (disabled || !cameraReady || runningRef.current) {
      return;
    }
    capturesRef.current.forEach((c) => URL.revokeObjectURL(c.preview));
    capturesRef.current = [];
    setCaptures([]);
    syncFiles([]);
    setPoseIndex(0);
    setSessionStarted(true);
    runningRef.current = true;
    runStep(0);
  };

  const retryCurrentStep = () => {
    if (disabled || !sessionStarted) {
      return;
    }
    const trimmed = capturesRef.current.slice(0, poseIndex);
    const removed = capturesRef.current.slice(poseIndex);
    removed.forEach((c) => URL.revokeObjectURL(c.preview));
    capturesRef.current = trimmed;
    setCaptures(trimmed);
    syncFiles(trimmed);
    runningRef.current = true;
    runStep(poseIndex);
  };

  const resetAll = () => {
    runningRef.current = false;
    capturesRef.current.forEach((c) => URL.revokeObjectURL(c.preview));
    capturesRef.current = [];
    setCaptures([]);
    syncFiles([]);
    setPoseIndex(0);
    setSessionStarted(false);
    setPhase('intro');
    setCountdown(0);
    setFlashOk(false);
    setHint({ status: 'waiting', text: 'Sẵn sàng — bấm "Bắt đầu quét tự động"' });
  };

  const progressPct =
    phase === 'complete' ? 100 : Math.round((captures.length / totalSteps) * 100);

  return (
    <div className="guided-enroll">
      <div className="guided-progress">
        <div className="guided-progress-bar" style={{ width: `${progressPct}%` }} />
        <span className="guided-progress-label">
          {phase === 'complete'
            ? `Hoàn tất ${totalSteps}/${totalSteps}`
            : sessionStarted
              ? `Bước ${Math.min(poseIndex + 1, totalSteps)}/${totalSteps}: ${currentPose?.title || ''}`
              : 'Chưa bắt đầu quét'}
        </span>
      </div>

      {sessionStarted && currentPose && phase !== 'complete' && (
        <div className="pose-instruction-card">
          <strong>{currentPose.title}</strong>
          <p>{currentPose.instruction}</p>
          <small>{currentPose.detail}</small>
        </div>
      )}

      <div className="camera-stage guided-stage">
        <video ref={videoRef} className="camera-video" muted playsInline />
        <canvas ref={canvasRef} hidden />
        <FaceGuideOverlay
          hint={hint}
          showCountdown={phase === 'countdown'}
          countdownValue={countdown}
          flashOk={flashOk}
        />
      </div>

      <div className="guided-actions">
        {!sessionStarted && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={startSession}
            disabled={disabled || !cameraReady}
          >
            Bắt đầu quét tự động
          </button>
        )}
        {sessionStarted && phase !== 'complete' && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={retryCurrentStep}
            disabled={disabled}
          >
            Chụp lại bước này
          </button>
        )}
        {(sessionStarted || captures.length > 0) && (
          <button type="button" className="btn btn-secondary" onClick={resetAll} disabled={disabled}>
            Quét lại từ đầu
          </button>
        )}
      </div>

      {captures.length > 0 && (
        <div className="capture-gallery">
          <p className="gallery-hint">Ảnh đã quét ({captures.length}/{totalSteps})</p>
          <div className="thumbs">
            {captures.map((item) => (
              <div key={item.id} className="thumb">
                <img src={item.preview} alt={item.label} />
                <span className="thumb-label">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ul className="enroll-tips">
        <li>Đặt mặt trong khung oval, nhìn thẳng ống kính</li>
        <li>Không khẩu trang / kính râm che mặt</li>
        <li>Đủ ánh sáng, khoảng cách 50–70 cm</li>
      </ul>
    </div>
  );
}
