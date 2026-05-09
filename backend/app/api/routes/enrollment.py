# backend/app/api/routes/enrollment.py

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from app.db.postgres import get_db
from app.services.enrollment_service import enrollment_service
from app.api.routes.auth import get_current_admin
from app.workers.celery_tasks import enroll_face_task
import base64

router = APIRouter(prefix="/api/enroll", tags=["enrollment"])


@router.post("/")
async def enroll_face(
    person_id: str     = Form(...),
    name: str          = Form(...),
    image: UploadFile  = File(...),
    db: Session        = Depends(get_db),
    _                  = Depends(get_current_admin)
):
    """
    Đăng ký khuôn mặt mới.
    Nhận person_id + name + ảnh → enroll vào hệ thống.
    """
    if image.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(400, "Chỉ chấp nhận ảnh JPEG hoặc PNG")

    image_bytes = await image.read()
    if len(image_bytes) > 10 * 1024 * 1024:  # 10MB
        raise HTTPException(400, "Ảnh quá lớn, tối đa 10MB")

    result = enrollment_service.enroll(
        image_bytes=image_bytes,
        person_code=person_id,
        name=name,
        db=db
    )

    if not result.success:
        raise HTTPException(400, result.message)

    return {
        "success": True,
        "person_id": result.person_id,
        "message": result.message
    }


@router.post("/bulk")
async def enroll_bulk(
    person_id: str     = Form(...),
    images: list[UploadFile] = File(...),
    _                  = Depends(get_current_admin)
):
    """
    Enroll nhiều ảnh cùng lúc → đẩy vào Celery queue.
    Dùng cho trường hợp enroll nhiều góc độ.
    """
    if len(images) > 10:
        raise HTTPException(400, "Tối đa 10 ảnh mỗi lần")

    task_ids = []
    for img in images:
        image_bytes = await img.read()
        task = enroll_face_task.delay(
            person_id=person_id,
            image_b64=base64.b64encode(image_bytes).decode()
        )
        task_ids.append(task.id)

    return {
        "success": True,
        "message": f"Đang xử lý {len(images)} ảnh trong nền",
        "task_ids": task_ids
    }


@router.delete("/{person_id}")
def delete_face(
    person_id: str,
    db: Session = Depends(get_db),
    _           = Depends(get_current_admin)
):
    """Xóa toàn bộ dữ liệu khuôn mặt của 1 người."""
    from app.db.qdrant import delete_by_person
    from app.db.postgres import FaceImage

    # Xóa trong Qdrant
    delete_by_person(person_id)

    # Xóa trong PostgreSQL
    db.query(FaceImage).filter(
        FaceImage.person_id == person_id
    ).delete()
    db.commit()

    return {"success": True, "message": f"Đã xóa khuôn mặt của {person_id}"}