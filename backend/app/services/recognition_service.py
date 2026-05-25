# backend/app/services/recognition_service.py

import logging
import numpy as np
from dataclasses import dataclass
from typing import Optional

from app.core.face_detector import face_detector
from app.core.face_embedder import face_embedder
from app.core.face_matcher import face_matcher, MatchResult
from app.core.liveness import liveness_detector
from app.core.landmark_3d import compute_landmarks_3d
from app.services.log_service import log_service
from app.config import settings

logger = logging.getLogger(__name__)


@dataclass
class RecognitionResult:
    success: bool
    matched: bool
    person_id: Optional[str]
    name: Optional[str]
    confidence: float
    bbox: dict
    is_live: bool
    message: str
    access_granted: bool
    score_2d: float = 0.0
    score_3d: Optional[float] = None
    z_variance: Optional[float] = None
    checkin_status: Optional[str] = None


class RecognitionService:

    def recognize(
        self,
        image_bytes: bytes,
        camera_id: str = "default",
        db=None
    ) -> RecognitionResult:
        import traceback as _tb

        try:
            outcome = face_detector.detect_from_bytes(image_bytes)
            if outcome.no_face_in_zone:
                return RecognitionResult(
                    success=False, matched=False, person_id=None, name=None,
                    confidence=0.0, bbox={}, is_live=False,
                    message="no_face_in_zone", access_granted=False
                )
            detected = outcome.face
            if detected is None:
                return RecognitionResult(
                    success=False, matched=False, person_id=None, name=None,
                    confidence=0.0, bbox={}, is_live=False,
                    message="Không phát hiện khuôn mặt", access_granted=False
                )

            try:
                liveness = liveness_detector.check(detected.face_array, image_bytes=image_bytes)
            except Exception as _e2:
                print(f"[RECOGNIZE ERROR] liveness: {type(_e2).__name__}: {_e2}", flush=True)
                print(_tb.format_exc(), flush=True)
                raise
            if not liveness.is_live:
                return RecognitionResult(
                    success=False, matched=False, person_id=None, name=None,
                    confidence=0.0, bbox=detected.bbox, is_live=False,
                    message=liveness.message, access_granted=False
                )

            try:
                embedding = face_embedder.get_embedding(detected.face_array)
            except Exception as _e3:
                print(f"[RECOGNIZE ERROR] embedder: {type(_e3).__name__}: {_e3}", flush=True)
                print(_tb.format_exc(), flush=True)
                raise

            landmarks_3d = None
            z_variance   = None
            if settings.landmark_3d_enabled:
                try:
                    landmarks_3d = compute_landmarks_3d(image_bytes)
                    if landmarks_3d:
                        z_vals     = [landmarks_3d[i] for i in range(2, len(landmarks_3d), 3)]
                        z_variance = float(np.var(z_vals))
                except Exception as _e:
                    print(f"[ERROR][Landmark block] {type(_e).__name__}: {_e}", flush=True)
                    print(_tb.format_exc(), flush=True)

            if (settings.antispoof_enabled
                    and z_variance is not None
                    and z_variance < settings.z_variance_min):
                logger.warning(
                    f"[AntiSpoof] REJECTED camera={camera_id} z_variance={z_variance:.6f}"
                )
                return RecognitionResult(
                    success=False, matched=False, person_id=None, name=None,
                    confidence=0.0, bbox=detected.bbox, is_live=False,
                    message="Phát hiện ảnh giả mạo", access_granted=False,
                    z_variance=z_variance
                )

            match: MatchResult = face_matcher.match(embedding, landmarks_3d=landmarks_3d)
            print(
                f"[Fusion] camera={camera_id} 2D={match.score_2d:.4f} "
                f"3D={match.score_3d} final={match.confidence:.4f} "
                f"z_var={z_variance}",
                flush=True
            )

            access_granted = match.matched and liveness.is_live

            checkin_status = None
            if db and match.matched:
                try:
                    checkin_status = log_service.save_log(
                        db=db,
                        person_id=match.person_id,
                        recognized=True,
                        confidence=match.confidence,
                        image_bytes=image_bytes,
                        camera_id=camera_id,
                        access_granted=access_granted
                    )
                except Exception as _e7:
                    print(f"[RECOGNIZE ERROR] save_log: {type(_e7).__name__}: {_e7}", flush=True)
                    print(_tb.format_exc(), flush=True)
                    raise

            return RecognitionResult(
                success=True,
                matched=match.matched,
                person_id=match.person_id,
                name=match.name,
                confidence=match.confidence,
                bbox=detected.bbox,
                is_live=liveness.is_live,
                message=match.message,
                access_granted=access_granted,
                checkin_status=checkin_status,
                score_2d=match.score_2d,
                score_3d=match.score_3d,
                z_variance=z_variance
            )

        except Exception as e:
            print(f"[RECOGNIZE ERROR] {type(e).__name__}: {e}", flush=True)
            print(_tb.format_exc(), flush=True)
            raise


recognition_service = RecognitionService()
