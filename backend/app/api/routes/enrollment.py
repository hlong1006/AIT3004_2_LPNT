# backend/app/api/routes/enrollment.py

import base64
from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.routes.auth import get_current_admin
from app.db.postgres import get_db
from app.services.enrollment_service import enrollment_service
from app.workers.celery_tasks import enroll_face_task

router = APIRouter(prefix="/api/enroll", tags=["enrollment"])


@router.post("/")
async def enroll_face(
    person_id: str = Form(...),
    name: str = Form(...),
    images: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """Đăng ký 1–10 ảnh khuôn mặt (nhiều góc)."""
    if not 1 <= len(images) <= 10:
        raise HTTPException(400, "Cần 1–10 ảnh mỗi lần đăng ký")

    success_count = 0
    last_message = ""
    person_db_id = None

    for img in images:
        if img.content_type not in ["image/jpeg", "image/png"]:
            raise HTTPException(400, f"Ảnh '{img.filename}' phải là JPEG hoặc PNG")

        image_bytes = await img.read()
        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(400, f"Ảnh '{img.filename}' quá lớn (tối đa 10MB)")

        result = enrollment_service.enroll(
            image_bytes=image_bytes,
            person_code=person_id,
            name=name,
            db=db,
        )
        last_message = result.message
        if result.success:
            success_count += 1
            person_db_id = result.person_id

    if success_count == 0:
        raise HTTPException(400, last_message or "Không phát hiện khuôn mặt trong các ảnh")

    return {
        "success": True,
        "person_id": person_db_id,
        "points_created": success_count,
        "message": f"Đăng ký thành công {success_count}/{len(images)} ảnh",
    }


@router.post("/bulk")
async def enroll_bulk(
    person_id: str = Form(...),
    images: list[UploadFile] = File(...),
    _=Depends(get_current_admin),
):
    """Enroll nhiều ảnh qua Celery (nền)."""
    if len(images) > 10:
        raise HTTPException(400, "Tối đa 10 ảnh mỗi lần")

    task_ids = []
    for img in images:
        image_bytes = await img.read()
        task = enroll_face_task.delay(
            person_id=person_id,
            image_b64=base64.b64encode(image_bytes).decode(),
        )
        task_ids.append(task.id)

    return {
        "success": True,
        "message": f"Đang xử lý {len(images)} ảnh trong nền",
        "task_ids": task_ids,
    }


@router.delete("/{person_id}")
def delete_face(
    person_id: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """Xóa toàn bộ dữ liệu khuôn mặt của 1 người."""
    from app.db.qdrant import delete_by_person
    from app.db.postgres import FaceImage

    delete_by_person(person_id)

    db.query(FaceImage).filter(FaceImage.person_id == person_id).delete()
    db.commit()

    return {"success": True, "message": f"Đã xóa khuôn mặt của {person_id}"}
