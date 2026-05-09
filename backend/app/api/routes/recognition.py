# backend/app/api/routes/recognition.py

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from app.db.postgres import get_db
from app.services.recognition_service import recognition_service
import json

router = APIRouter(tags=["recognition"])


@router.websocket("/ws/recognize")
async def recognize_stream(
    websocket: WebSocket,
    camera_id: str = "default",
    db: Session    = Depends(get_db)
):
    """
    WebSocket endpoint nhận stream frame từ frontend.
    Mỗi frame → nhận diện → trả về JSON kết quả.
    """
    await websocket.accept()
    print(f"[WS] Camera {camera_id} kết nối")

    try:
        while True:
            # Nhận frame dạng binary
            frame_bytes = await websocket.receive_bytes()

            # Nhận diện
            result = recognition_service.recognize(
                image_bytes=frame_bytes,
                camera_id=camera_id,
                db=db
            )

            # Trả về JSON
            await websocket.send_text(json.dumps({
                "success":        result.success,
                "matched":        result.matched,
                "person_id":      result.person_id,
                "name":           result.name,
                "confidence":     result.confidence,
                "bbox":           result.bbox,
                "is_live":        result.is_live,
                "message":        result.message,
                "access_granted": result.access_granted
            }))

    except WebSocketDisconnect:
        print(f"[WS] Camera {camera_id} ngắt kết nối")
    except Exception as e:
        print(f"[WS] Lỗi: {e}")
        await websocket.close()