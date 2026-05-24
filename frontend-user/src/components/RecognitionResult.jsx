function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString("vi-VN");
}

export default function RecognitionResult({ result }) {
  if (!result) {
    return (
      <div className="recognition-card recognition-idle">
        <p>Đang chờ nhận diện...</p>
      </div>
    );
  }

  return (
    <div className="recognition-card recognition-success">
      <div className="result-label">Nhận diện thành công</div>
      <div className="result-name">{result.name}</div>
      <div className="result-meta">
        <span>Độ tin cậy: {(result.confidence * 100).toFixed(1)}%</span>
        <span>Thời điểm: {formatTime(result.timestamp)}</span>
      </div>
    </div>
  );
}
