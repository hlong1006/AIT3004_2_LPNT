import { GUIDE } from '../utils/faceGuide';

export default function FaceGuideOverlay({ hint, showCountdown, countdownValue }) {
  const statusClass = hint?.status ? `guide-hint--${hint.status}` : '';

  return (
    <div className="face-guide-overlay" aria-hidden="true">
      <svg className="face-guide-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <mask id="oval-mask-user">
            <rect width="100" height="100" fill="white" />
            <ellipse
              cx={GUIDE.cxRatio * 100}
              cy={GUIDE.cyRatio * 100}
              rx={(GUIDE.wRatio * 100) / 2}
              ry={(GUIDE.hRatio * 100) / 2}
              fill="black"
            />
          </mask>
        </defs>
        <rect width="100" height="100" fill="rgba(0,0,0,0.5)" mask="url(#oval-mask-user)" />
        <ellipse
          cx={GUIDE.cxRatio * 100}
          cy={GUIDE.cyRatio * 100}
          rx={(GUIDE.wRatio * 100) / 2}
          ry={(GUIDE.hRatio * 100) / 2}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="0.7"
        />
      </svg>

      {showCountdown && countdownValue > 0 && (
        <div className="guide-countdown">{countdownValue}</div>
      )}

      {hint?.text && (
        <div className={`guide-hint-banner ${statusClass}`}>{hint.text}</div>
      )}
    </div>
  );
}
