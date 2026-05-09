export default function RecognitionResult({ result }) {
  if (!result) {
    return (
      <div className="recognition-card recognition-idle">
        <p>Dang cho nhan dien...</p>
      </div>
    );
  }

  return (
    <div className="recognition-card recognition-success">
      <strong>Xin chao {result.name}</strong>
      <small>Do tin cay: {(result.confidence * 100).toFixed(1)}%</small>
    </div>
  );
}
