import { CheckCircle2, Clock, Zap } from "lucide-react";

function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString("vi-VN");
}

export default function RecognitionResult({ result }) {
  if (!result) {
    return (
      <div className="recognition-card recognition-idle">
        <p style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
          <span style={{ fontSize: 20 }}>👁️</span>
          Đang chờ nhận diện...
        </p>
      </div>
    );
  }

  return (
    <div className="recognition-card recognition-success">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <CheckCircle2 size={16} color="var(--accent)" strokeWidth={2} />
        <div className="result-label">Nhận diện thành công</div>
      </div>
      <div className="result-name">{result.name}</div>
      <div className="result-meta">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Zap size={12} />
          Độ tin cậy: {(result.confidence * 100).toFixed(1)}%
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Clock size={12} />
          {formatTime(result.timestamp)}
        </span>
      </div>
    </div>
  );
}
