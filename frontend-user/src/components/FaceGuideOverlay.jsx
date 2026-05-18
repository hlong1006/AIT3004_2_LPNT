import { GUIDE } from '../utils/faceGuide';

export default function FaceGuideOverlay({ hint, showCountdown, countdownValue }) {
  const statusClass = hint?.status ? `guide-hint--${hint.status}` : '';
  const enlargedWRatio = GUIDE.wRatio * 1.5;
  const enlargedHRatio = GUIDE.hRatio * 1.5;
  const rectX = (GUIDE.cxRatio - enlargedWRatio / 2) * 100;
  const rectY = (GUIDE.cyRatio - enlargedHRatio / 2) * 100;
  const rectW = enlargedWRatio * 100;
  const rectH = enlargedHRatio * 100;
  const borderRadius = 4;

  return (
    <div className="face-guide-overlay" aria-hidden="true">
      <svg className="face-guide-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <mask id="rect-mask-user">
            <rect width="100" height="100" fill="white" />
            
            <rect
              x={rectX} y={rectY} width={rectW} height={rectH}
              rx={borderRadius} ry={borderRadius}
              fill="black"
            />
          </mask>
        </defs>
        <rect width="100" height="100" fill="rgba(0,0,0,0.5)" mask="url(#rect-mask-user)" />

        <rect
          x={rectX} y={rectY} width={rectW} height={rectH}
          rx={borderRadius} ry={borderRadius}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.0"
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