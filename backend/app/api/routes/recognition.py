from __future__ import annotations

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.recognition_service import RecognitionService

router = APIRouter(tags=["recognition"])
recognition_service = RecognitionService()


@router.websocket("/ws/recognition")
async def recognition_websocket(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            payload = await websocket.receive_json()
            frame_base64 = payload.get("frame", "")
            response = recognition_service.process_base64_frame(frame_base64)
            await websocket.send_json(response)
    except WebSocketDisconnect:
        return