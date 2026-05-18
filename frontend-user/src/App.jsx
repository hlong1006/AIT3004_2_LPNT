import { useCallback, useState } from "react";
import CameraStream from "./components/CameraStream";
import RecognitionResult from "./components/RecognitionResult";
import AccessLog from "./components/AccessLog";

export default function App() {
  const [latestResult, setLatestResult] = useState(null);
  const [logs, setLogs] = useState([]);

  const handleRecognition = useCallback((payload) => {
    const knownFace = payload.faces?.find((face) => face.name && face.name !== "Unknown");
    if (!knownFace) {
      return;
    }

    const event = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name: knownFace.name,
      confidence: Number(knownFace.confidence || 0),
      timestamp: payload.timestamp || new Date().toISOString(),
    };

    setLatestResult(event);
    setLogs((previous) => [event, ...previous].slice(0, 20));
  }, []);

  return (
    <main className="app-layout">
      <section className="camera-section">
        <h1>Kiosk Nhận Diện Khuôn Mặt</h1>
        <CameraStream fps={5} onRecognition={handleRecognition} />
        <RecognitionResult result={latestResult} />
      </section>
      <aside className="log-section">
        <AccessLog logs={logs} />
      </aside>
    </main>
  );
}