function formatTime(isoString) {
  const date = new Date(isoString);
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
}

export default function AccessLog({ logs }) {
  return (
    <div className="access-log-card">
      <h2>Lich su realtime</h2>
      {logs.length === 0 ? (
        <p>Chua co ban ghi.</p>
      ) : (
        <ul className="log-list">
          {logs.map((log) => (
            <li key={log.id}>
              <strong>{log.name}</strong>
              <span>{formatTime(log.timestamp)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
