import { GUIDE } from '../utils/faceGuide';

export default function FaceGuideOverlay({ hint, showCountdown, countdownValue, flashOk }) {
  const statusClass = hint?.status ? `guide-hint--${hint.status}` : '';

  const scaleX = 0.65; 
  const scaleY = 1.20;

  const rxValue = (GUIDE.wRatio * 100 * scaleX) / 2;
  const ryValue = (GUIDE.hRatio * 100 * scaleY) / 2;

  return (
    <div className="face-guide-overlay" aria-hidden="true">
      <svg className="face-guide-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <mask id="oval-mask-admin">
            <rect width="100" height="100" fill="white" />
            <ellipse
              cx={GUIDE.cxRatio * 100}
              cy={GUIDE.cyRatio * 100}
              rx={rxValue}
              ry={ryValue}
              fill="black"
            />
          </mask>
        </defs>
        
        <rect width="100" height="100" fill="rgba(0,0,0,0.45)" mask="url(#oval-mask-admin)" />
        
        <ellipse
          cx={GUIDE.cxRatio * 100}
          cy={GUIDE.cyRatio * 100}
          rx={rxValue}
          ry={ryValue}
          fill="none"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="0.6"
          strokeDasharray="4 2"
        />
      </svg>

      {showCountdown && countdownValue > 0 && (
        <div className="guide-countdown">{countdownValue}</div>
      )}

      {flashOk && <div className="guide-flash-ok">✓ Đã chụp</div>}

      {hint?.text && !showCountdown && !flashOk && (
        <div className={`guide-hint-banner ${statusClass}`}>{hint.text}</div>
      )}
    </div>
  );
}