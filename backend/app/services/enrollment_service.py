# backend/app/services/enrollment_service.py

from app.core.face_detector import face_detector
from app.core.face_embedder import face_embedder
from app.db.qdrant import upsert_vector
from app.db.minio import upload_image
from app.db.postgres import get_db, Employee, FaceImage
from dataclasses import dataclass


@dataclass
class EnrollmentResult:
    success: bool
    person_id: str | None
    message: str


class EnrollmentService:

    def enroll(
        self,
        image_bytes: bytes,
        person_id: str,
        db
    ) -> EnrollmentResult:
        """
        Luồng enroll:
        1. Detect khuôn mặt
        2. Trích embedding
        3. Lưu ảnh lên MinIO
        4. Lưu embedding vào Qdrant
        5. Lưu metadata vào PostgreSQL
        """

        # ── 1. Detect ──
        detected = face_detector.detect_from_bytes(image_bytes)
        if detected is None:
            return EnrollmentResult(
                success=False,
                person_id=None,
                message="Không phát hiện khuôn mặt trong ảnh"
            )

        # ── 2. Embedding ──
        embedding = face_embedder.get_embedding(detected.face_array)

        # ── 3. Upload ảnh lên MinIO ──
        minio_key = upload_image(
            image_bytes=image_bytes,
            folder="faces",
            filename=f"{person_id}_{id(image_bytes)}.jpg"
        )

        # ── 4. Lưu vào Qdrant ──
        qdrant_id = upsert_vector(
            embedding=embedding,
            person_id=person_id
        )

        # ── 5. Lưu vào PostgreSQL ──
        face_image = FaceImage(
            person_id=person_id,
            minio_key=minio_key,
            qdrant_id=qdrant_id
        )
        db.add(face_image)
        db.commit()

        return EnrollmentResult(
            success=True,
            person_id=person_id,
            message="Đăng ký khuôn mặt thành công"
        )


enrollment_service = EnrollmentService()