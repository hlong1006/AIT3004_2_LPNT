# backend/app/services/log_service.py

from app.db.minio import upload_image
from app.db.postgres import AccessLog, Employee
import uuid


class LogService:

    def save_log(
        self,
        db,
        person_id: str | None,
        recognized: bool,
        confidence: float,
        image_bytes: bytes,
        camera_id: str = "default",
        access_granted: bool = False
    ) -> None:
        """
        Lưu access log:
        1. Upload snapshot lên MinIO
        2. Snapshot employee code+name tại thời điểm insert
        3. Ghi record vào PostgreSQL
        """
        try:
            # ── 1. Upload snapshot ──
            snapshot_key = upload_image(
                image_bytes=image_bytes,
                folder="snapshots",
                filename=f"{uuid.uuid4()}.jpg"
            )

            # ── 2. Snapshot employee info ──
            employee_code = None
            employee_name = None
            if recognized and person_id:
                emp = db.query(Employee).filter(Employee.id == person_id).first()
                if emp:
                    employee_code = emp.code
                    employee_name = emp.name

            # ── 3. Ghi vào PostgreSQL ──
            log = AccessLog(
                person_id=person_id,
                employee_code=employee_code,
                employee_name=employee_name,
                recognized=recognized,
                confidence=confidence,
                snapshot_key=snapshot_key,
                camera_id=camera_id,
                access_granted=access_granted
            )
            db.add(log)
            db.commit()

        except Exception as e:
            print(f"[LogService] Lỗi ghi log: {e}")
            db.rollback()


log_service = LogService()
