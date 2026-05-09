from __future__ import annotations

from base64 import b64decode
from dataclasses import dataclass
from datetime import datetime
from typing import Any

import numpy as np
from app.core.face_detector import FaceDetector


@dataclass
class FaceResult:
    x: int
    y: int
    w: int
    h: int
    name: str
    confidence: float


class RecognitionService:
    def __init__(self) -> None:
        self.detector = FaceDetector()

    def process_base64_frame(self, frame_base64: str) -> dict[str, Any]:
        frame = self._decode_frame(frame_base64)
        if frame is None:
            return {"type": "recognition", "faces": [], "timestamp": self._now_iso()}

        detected_faces = self.detector.detect(frame)

        faces = [
            FaceResult(
                x=int(x),
                y=int(y),
                w=int(w),
                h=int(h),
                name="Unknown",
                confidence=0.0,
            )
            for (x, y, w, h) in detected_faces
        ]

        # TODO: inject face embedding + matching + MySQL logging here.
        return {
            "type": "recognition",
            "faces": [face.__dict__ for face in faces],
            "timestamp": self._now_iso(),
        }

    @staticmethod
    def _decode_frame(frame_base64: str) -> np.ndarray | None:
        try:
            if "," in frame_base64:
                frame_base64 = frame_base64.split(",", 1)[1]
            image_bytes = b64decode(frame_base64)
            np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
            frame = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
            return frame
        except Exception:
            return None

    @staticmethod
    def _now_iso() -> str:
        return datetime.utcnow().isoformat() + "Z"