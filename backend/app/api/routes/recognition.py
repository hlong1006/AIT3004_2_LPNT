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
    print(f"[WS] Camera {camera_id} kết nối", flush=True)

    try:
        while True:
            message = await websocket.receive()
            if message.get("type") == "websocket.disconnect":
                print(f"[WS] Camera {camera_id} ngắt kết nối", flush=True)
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

            result = recognition_service.recognize(
                image_bytes=frame_bytes,
                camera_id=camera_id,
                db=db
            )

            try:
                response_data = {
                    "success": result.success,
                    "matched": result.matched,
                    "person_id": result.person_id,
                    "name": result.name,
                    "confidence": result.confidence,
                    "bbox": result.bbox,
                    "is_live": result.is_live,
                    "message": result.message,
                    "access_granted": result.access_granted,
                    "score_2d": result.score_2d,
                    "score_3d": result.score_3d,
                    "z_variance": result.z_variance,
                    "status": result.message,
                    "checkin_status": result.checkin_status,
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
                await websocket.send_text(json.dumps(response_data))
            except Exception as _resp_e:
                import traceback as _tb_resp
                print(f"[ERROR][WS BUILD-RESPONSE] {type(_resp_e).__name__}: {_resp_e}", flush=True)
                print(_tb_resp.format_exc(), flush=True)
                raise

    except WebSocketDisconnect:
        print(f"[WS] Camera {camera_id} ngắt kết nối", flush=True)
    except Exception as e:
        import traceback
        print(f"[ERROR][WS] {type(e).__name__}: {e}", flush=True)
        print(traceback.format_exc())
        try:
            await websocket.close()
        except RuntimeError:
            pass