# backend/app/api/routes/recognition.py

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from app.db.postgres import get_db
from app.services.recognition_service import recognition_service
import base64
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
            message = await websocket.receive()
            if message.get("type") == "websocket.disconnect":
                print(f"[WS] Camera {camera_id} ngắt kết nối")
                break
            frame_bytes = None
            if "bytes" in message and message["bytes"] is not None:
                frame_bytes = message["bytes"]
            elif "text" in message and message["text"]:
                payload = json.loads(message["text"])
                frame_data = payload.get("frame", "")
                if frame_data.startswith("data:image"):
                    frame_data = frame_data.split(",", 1)[1]
                frame_bytes = base64.b64decode(frame_data)

            if not frame_bytes:
                continue

            # Nhận diện
            result = recognition_service.recognize(
                image_bytes=frame_bytes,
                camera_id=camera_id,
                db=db
            )

            # Trả về JSON
            await websocket.send_text(
                json.dumps(
                    {
                        "success": result.success,
                        "matched": result.matched,
                        "person_id": result.person_id,
                        "name": result.name,
                        "confidence": result.confidence,
                        "bbox": result.bbox,
                        "is_live": result.is_live,
                        "message": result.message,
                        "access_granted": result.access_granted,
                        "timestamp": None,
                        "faces": [
                            {
                                "x": result.bbox.get("x", 0),
                                "y": result.bbox.get("y", 0),
                                "w": result.bbox.get("w", 0),
                                "h": result.bbox.get("h", 0),
                                "name": result.name if result.matched else "Unknown",
                                "confidence": result.confidence,
                            }
                        ]
                        if result.bbox
                        else [],
                    }
                )
            )

    except WebSocketDisconnect:
        print(f"[WS] Camera {camera_id} ngắt kết nối")
    except Exception as e:
        print(f"[WS] Lỗi: {e}")
        try:
            await websocket.close()
        except RuntimeError:
            pass