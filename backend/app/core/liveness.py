# backend/app/core/liveness.py

import cv2
import numpy as np
from dataclasses import dataclass
from app.config import settings


@dataclass
class LivenessResult:
    """Kết quả kiểm tra liveness."""
    is_live: bool
    score: float
    message: str


class LivenessDetector:
    """
    Anti-spoofing dùng DeepFace (MiniFASNet bên trong).
    Cần ảnh gốc full-frame (image_bytes) vì MiniFASNet yêu cầu
    crop rộng với viền nền — không dùng crop 112×112 của ArcFace.
    """

    def check(self, face_array: np.ndarray, image_bytes: bytes = None) -> LivenessResult:
        if not settings.liveness_enabled:
            return LivenessResult(is_live=True, score=1.0, message="Liveness check tắt")

        if image_bytes is None:
            print("[Liveness] WARNING: no full image bytes, skipping anti-spoof", flush=True)
            return LivenessResult(is_live=True, score=1.0, message="Liveness check bỏ qua (không có ảnh gốc)")

        try:
            from deepface import DeepFace

            nparr  = np.frombuffer(image_bytes, np.uint8)
            img_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img_bgr is None:
                raise ValueError("Không decode được ảnh từ image_bytes")

            faces = DeepFace.extract_faces(
                img_path=img_bgr,
                anti_spoofing=True,
                enforce_detection=False,
                detector_backend="opencv",
            )

            if not faces:
                print("[Liveness] score=None is_real=None (DeepFace không detect được mặt)", flush=True)
                return LivenessResult(is_live=True, score=0.5, message="DeepFace không phát hiện mặt, cho qua")

            face_data       = faces[0]
            is_real         = face_data.get("is_real", True)
            antispoof_score = float(face_data.get("antispoof_score", 0.5))
            print(f"[Liveness] antispoof_score={antispoof_score:.4f} is_real={is_real}", flush=True)

            if is_real:
                return LivenessResult(
                    is_live=True,
                    score=round(antispoof_score, 4),
                    message="Khuôn mặt thật",
                )
            else:
                return LivenessResult(
                    is_live=False,
                    score=round(antispoof_score, 4),
                    message="Phát hiện ảnh giả / màn hình",
                )

        except ValueError as e:
            if "Spoof detected" in str(e):
                print(f"[Liveness] Spoof detected (ValueError): {e}", flush=True)
                return LivenessResult(is_live=False, score=0.0, message="Phát hiện ảnh giả / màn hình")
            print(f"[Liveness] ValueError: {e}, fallback is_live=True", flush=True)
            return LivenessResult(is_live=True, score=0.5, message=f"Lỗi kiểm tra: {str(e)}")
        except Exception as e:
            print(f"[Liveness] {type(e).__name__}: {e}, fallback is_live=True", flush=True)
            return LivenessResult(is_live=True, score=0.5, message=f"Lỗi kiểm tra: {str(e)}")


# Singleton
liveness_detector = LivenessDetector()
