import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_CAPTURES = 10;

/**
 * Webcam capture cho đăng ký khuôn mặt — chụp nhiều góc (tối đa 10 ảnh).
 * Gọi onChange(files) mỗi khi danh sách ảnh chụp thay đổi.
 */
export default function CameraCapture({ onChange, disabled = false }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const capturesRef = useRef([]);

  const [cameraStatus, setCameraStatus] = useState('Đang mở camera...');
  const [captures, setCaptures] = useState([]);

  const syncFiles = useCallback(
    (items) => {
      capturesRef.current = items;
      onChange?.(items.map((item) => item.file));
    },
    [onChange],
  );

  useEffect(() => {
    let active = true;

    const startCamera = async () => {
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
        setCameraStatus('Camera sẵn sàng — nhìn thẳng vào ống kính rồi bấm Chụp');
      } catch {
        setCameraStatus('Không truy cập được webcam. Hãy cho phép quyền camera.');
      }
    };

    startCamera();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      capturesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, []);

  const takePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || disabled) {
      return;
    }
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraStatus('Camera chưa sẵn sàng, thử lại sau vài giây');
      return;
    }
    if (captures.length >= MAX_CAPTURES) {
      setCameraStatus(`Tối đa ${MAX_CAPTURES} ảnh mỗi lần đăng ký`);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }
        const file = new File([blob], `capture_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const preview = URL.createObjectURL(blob);
        const next = [...captures, { id: crypto.randomUUID(), file, preview }];
        setCaptures(next);
        syncFiles(next);
        setCameraStatus(`Đã chụp ${next.length}/${MAX_CAPTURES} ảnh — có thể chụp thêm góc khác`);
      },
      'image/jpeg',
      0.92,
    );
  };

  const removeCapture = (id) => {
    const target = captures.find((c) => c.id === id);
    if (target) {
      URL.revokeObjectURL(target.preview);
    }
    const next = captures.filter((c) => c.id !== id);
    setCaptures(next);
    syncFiles(next);
    if (next.length === 0) {
      setCameraStatus('Camera sẵn sàng — chụp ít nhất 1 ảnh khuôn mặt');
    }
  };

  const clearAll = () => {
    captures.forEach((c) => URL.revokeObjectURL(c.preview));
    setCaptures([]);
    syncFiles([]);
    setCameraStatus('Đã xóa hết ảnh — chụp lại');
  };

  return (
    <div className="camera-capture">
      <p className="camera-status">{cameraStatus}</p>

      <div className="camera-stage">
        <video ref={videoRef} className="camera-video" muted playsInline />
        <canvas ref={canvasRef} hidden />
      </div>

      <div className="camera-actions">
        <button
          type="button"
          onClick={takePhoto}
          disabled={disabled || captures.length >= MAX_CAPTURES}
          className="btn btn-primary"
        >
          Chụp ảnh
        </button>
        {captures.length > 0 && (
          <button type="button" onClick={clearAll} disabled={disabled} className="btn btn-secondary">
            Xóa tất cả ảnh
          </button>
        )}
      </div>

      {captures.length > 0 && (
        <div className="capture-gallery">
          <p className="gallery-hint">
            Nên chụp 2–3 góc (thẳng, hơi nghiêng) để nhận diện chính xác hơn.
          </p>
          <div className="thumbs">
            {captures.map((item, index) => (
              <div key={item.id} className="thumb">
                <img src={item.preview} alt={`Ảnh ${index + 1}`} />
                <button
                  type="button"
                  className="thumb-remove"
                  onClick={() => removeCapture(item.id)}
                  disabled={disabled}
                  aria-label="Xóa ảnh"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
