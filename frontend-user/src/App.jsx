import { useCallback, useEffect, useState } from "react";

const DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function fmt2(n) { return String(n).padStart(2, '0'); }
function getTimeStr(d) { return `${fmt2(d.getHours())}:${fmt2(d.getMinutes())}:${fmt2(d.getSeconds())}`; }
function getDateStr(d) {
  return `${DAYS[d.getDay()]}, ${fmt2(d.getDate())}/${fmt2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
import CameraStream from "./components/CameraStream";
import RecognitionResult from "./components/RecognitionResult";
import AccessLog from "./components/AccessLog";

export default function App() {
  const [latestResult, setLatestResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleRecognition = useCallback((payload) => {
    if (payload.checkin_status === 'spoof') {
      setLatestResult({ spoof: true });
      setTimeout(() => setLatestResult(null), 3000);
      return;
    }
    if (payload.checkin_status === 'pending') {
      setLatestResult({ pending: true, pending_count: payload.pending_count || 0 });
      return;
    }
    if (payload.checkin_status === 'unknown') {
      setLatestResult({ unknown: true });
      return;
    }
    const knownFace = payload.faces?.find((face) => face.name && face.name !== "Unknown");
    if (knownFace) {
      const event = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name: knownFace.name,
        confidence: Number(knownFace.confidence || 0),
        timestamp: payload.timestamp || new Date().toISOString(),
        status: payload.checkin_status || 'new_checkin',
      };
      setLatestResult(event);
      if (event.status === 'new_checkin') {
        setLogs((previous) => [event, ...previous].slice(0, 20));
      }
    } else if (payload.faces?.some((f) => f.name === "Unknown")) {
      setLatestResult({ unknown: true });
    }
  }, []);

  const handleFaceStatusChange = useCallback((status) => {
    if (status !== 'ok') setLatestResult(null);
  }, []);

  return (
    <main className="app-layout">
      <section className="camera-section">
        <div className="camera-header">
          <h1>Kiosk Nhận Diện Khuôn Mặt</h1>
          <div className="clock-display">
            <div className="clock-time">{getTimeStr(now)}</div>
            <div className="clock-date">{getDateStr(now)}</div>
          </div>
        </div>
        <CameraStream fps={5} onRecognition={handleRecognition} onFaceStatusChange={handleFaceStatusChange} />
        <RecognitionResult result={latestResult} />
      </section>
      <aside className="log-section">
        <AccessLog logs={logs} />
      </aside>
    </main>
  );
}