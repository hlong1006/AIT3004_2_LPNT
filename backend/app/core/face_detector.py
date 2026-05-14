# backend/app/core/face_detector.py

import cv2
import numpy as np
from deepface import DeepFace
from dataclasses import dataclass
from typing import Optional

DETECTOR_BACKEND = "mtcnn"   # Was: "opencv" - mtcnn gives 5 landmarks for proper ArcFace alignment


@dataclass
class DetectedFace:
    """Kết quả sau khi detect 1 khuôn mặt."""
    face_array: np.ndarray      # ảnh đã crop + align, shape (112, 112, 3)
    bbox: dict                  # {"x": int, "y": int, "w": int, "h": int}
    confidence: float           # độ tin cậy của detector


class FaceDetector:

    def __init__(self, detector_backend: str = DETECTOR_BACKEND):
        """
        detector_backend: retinaface (chính xác) | opencv (nhanh) | mtcnn
        """
        self.detector_backend = detector_backend

    def detect(self, image: np.ndarray) -> Optional[DetectedFace]:
        """
        Nhận ảnh numpy array (BGR) → trả về DetectedFace hoặc None.
        Lấy khuôn mặt có confidence cao nhất nếu có nhiều mặt.
        """
        try:
            results = DeepFace.extract_faces(
                img_path=image,
                detector_backend=self.detector_backend,
                align=True,
                enforce_detection=True
            )

            if not results:
                return None

            # Lấy mặt có confidence cao nhất
            best = max(results, key=lambda x: x.get("confidence", 0))

            # Convert về uint8 (DeepFace trả về float 0-1)
            face_arr = (best["face"] * 255).astype(np.uint8)
            face_arr = cv2.resize(face_arr, (112, 112))
            face_arr = cv2.cvtColor(face_arr, cv2.COLOR_RGB2BGR)

            facial_area = best.get("facial_area", {})
            bbox = {
                "x": facial_area.get("x", 0),
                "y": facial_area.get("y", 0),
                "w": facial_area.get("w", 0),
                "h": facial_area.get("h", 0),
            }

            return DetectedFace(
                face_array=face_arr,
                bbox=bbox,
                confidence=best.get("confidence", 0.0)
            )

        except ValueError:
            # Không phát hiện khuôn mặt
            return None
        except Exception as e:
            print(f"[FaceDetector] Lỗi: {e}")
            return None

    def detect_from_bytes(self, image_bytes: bytes) -> Optional[DetectedFace]:
        """Nhận raw bytes (từ upload hoặc WebSocket) → detect."""
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if image is None:
            return None
        return self.detect(image)


# Singleton — dùng chung toàn app, tránh load model nhiều lần
face_detector = FaceDetector(detector_backend=DETECTOR_BACKEND)