import { useState, useEffect, useRef } from 'react';

function formatTimeShort(isoString) {
  return new Date(isoString).toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' });
}

function capitalizeName(name) {
  return name
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export default function RecognitionResult({ result }) {
  const [displayResult, setDisplayResult] = useState(result);
  const [animClass, setAnimClass]         = useState('');
  const prevRef  = useRef(result);
  const timerRef = useRef(null);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = result;

    if (!result && prev) {
      setAnimClass('anim-fade-out');
      timerRef.current = setTimeout(() => {
        setDisplayResult(null);
        setAnimClass('');
      }, 200);
    } else if (result && !result.unknown) {
      setDisplayResult(result);
      setAnimClass('anim-enter-success');
      timerRef.current = setTimeout(() => setAnimClass(''), 400);
    } else if (result && result.unknown) {
      setDisplayResult(result);
      setAnimClass('anim-shake');
      timerRef.current = setTimeout(() => setAnimClass(''), 400);
    } else {
      setDisplayResult(result);
      setAnimClass('');
    }

    return () => clearTimeout(timerRef.current);
  }, [result]);

  if (!displayResult) {
    return (
      <div className={`recognition-card recognition-idle ${animClass}`}>
        <p>Đang chờ nhận diện...</p>
      </div>
    );
  }

  if (displayResult.unknown) {
    return (
      <div className={`recognition-card recognition-unknown ${animClass}`}>
        <p>Không nhận diện được nhân viên này</p>
      </div>
    );
  }

  const isAlreadyIn = displayResult.status === 'already_checked_in';

  if (isAlreadyIn) {
    return (
      <div className={`recognition-card recognition-checkedin ${animClass}`}>
        <div className="result-label" style={{ color: '#0ea5e9', opacity: 1 }}>Đã điểm danh hôm nay</div>
        <div className="result-name" style={{ color: '#0369a1' }}>
          Xin chào, {capitalizeName(displayResult.name)}!
        </div>
        <div className="result-meta">
          <span>Bạn đã điểm danh hôm nay rồi</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`recognition-card recognition-success ${animClass}`}>
      <div className="result-label">Nhận diện thành công</div>
      <div className="result-name">Xin chào, {capitalizeName(displayResult.name)}!</div>
      <div className="result-meta">
        <span>✓ Đã điểm danh thành công lúc {formatTimeShort(displayResult.timestamp)} • Độ tin cậy: {(displayResult.confidence * 100).toFixed(1)}%</span>
      </div>
    </div>
  );
}
