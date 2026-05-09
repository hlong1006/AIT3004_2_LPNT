# backend/app/services/recognition_service.py

from app.core.face_detector import face_detector
from app.core.face_embedder import face_embedder
from app.core.face_matcher import face_matcher, MatchResult
from app.core.liveness import liveness_detector
from app.services.log_service import log_service
from dataclasses import dataclass


@dataclass
class RecognitionResult:
    success: bool
    matched: bool
    person_id: str | None
    name: str | None
    confidence: float
    bbox: dict
    is_live: bool
    message: str
    access_granted: bool


class RecognitionService:

    def recognize(
        self,
        image_bytes: bytes,
        camera_id: str = "default",
        db = None
    ) -> RecognitionResult:
        """
        Luồng nhận diện:
        1. Detect khuôn mặt
        2. Kiểm tra liveness
        3. Trích embedding
        4. So khớp trong Qdrant
        5. Ghi log
        """

        # ── 1. Detect ──
        detected = face_detector.detect_from_bytes(image_bytes)
        if detected is None:
            return RecognitionResult(
                success=False,
                matched=False,
                person_id=None,
                name=None,
                confidence=0.0,
                bbox={},
                is_live=False,
                message="Không phát hiện khuôn mặt",
                access_granted=False
            )

        # ── 2. Liveness check ──
        liveness = liveness_detector.check(detected.face_array)
        if not liveness.is_live:
            return RecognitionResult(
                success=False,
                matched=False,
                person_id=None,
                name=None,
                confidence=0.0,
                bbox=detected.bbox,
                is_live=False,
                message=liveness.message,
                access_granted=False
            )

        # ── 3. Embedding ──
        embedding = face_embedder.get_embedding(detected.face_array)

        # ── 4. Match ──
        match: MatchResult = face_matcher.match(embedding)

        access_granted = match.matched and liveness.is_live

        # ── 5. Ghi log (background) ──
        if db:
            log_service.save_log(
                db=db,
                person_id=match.person_id,
                recognized=match.matched,
                confidence=match.confidence,
                image_bytes=image_bytes,
                camera_id=camera_id,
                access_granted=access_granted
            )

        return RecognitionResult(
            success=True,
            matched=match.matched,
            person_id=match.person_id,
            name=match.name,
            confidence=match.confidence,
            bbox=detected.bbox,
            is_live=liveness.is_live,
            message=match.message,
            access_granted=access_granted
        )


recognition_service = RecognitionService()