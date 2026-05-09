import os
from contextlib import asynccontextmanager
from datetime import datetime
from typing import List, Optional

import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from db.faiss_client import get_faiss
from db.mysql_client import (
    get_person,
    insert_person,
    insert_recognition_log,
    list_persons,
    person_exists,
)
from models.embedder import EmbedderInterface, get_embedder
from storage.minio_client import get_minio, upload_bytes

# ── Lifespan: khởi tạo embedder + FAISS 1 lần khi start ──────────────────────

embedder: EmbedderInterface | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global embedder
    embedder = get_embedder()
    get_faiss()   # load index từ disk (hoặc tạo mới nếu chưa có)
    get_minio()   # kiểm tra kết nối MinIO + tạo bucket
    yield
    # cleanup nếu cần


app = FastAPI(title="Face Recognition API", lifespan=lifespan)


# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok"}


# ── Enroll ────────────────────────────────────────────────────────────────────

@app.post("/enroll")
async def enroll(
    person_id: str = Form(...),
    full_name: str = Form(...),
    department: Optional[str] = Form(None),
    role: Optional[str] = Form(None),
    files: List[UploadFile] = File(...),
):
    if not files:
        raise HTTPException(status_code=400, detail="Cần ít nhất 1 ảnh")

    if person_exists(person_id):
        raise HTTPException(status_code=409, detail=f"person_id '{person_id}' đã tồn tại")

    embeddings = []
    uploaded_keys = []

    for i, file in enumerate(files):
        img_bytes = await file.read()

        # Trích xuất embedding từ mỗi ảnh
        try:
            emb = embedder.extract(img_bytes)
        except Exception as e:
            raise HTTPException(status_code=422, detail=f"Lỗi xử lý ảnh {file.filename}: {e}")

        embeddings.append(emb)

        # Upload ảnh gốc lên MinIO
        object_name = f"raw_images/{person_id}/{i:03d}_{file.filename or 'image.jpg'}"
        upload_bytes(img_bytes, object_name)
        uploaded_keys.append(object_name)

    # Tính embedding trung bình rồi L2-normalize
    avg_emb = np.mean(embeddings, axis=0).astype(np.float32)
    norm = np.linalg.norm(avg_emb)
    if norm > 0:
        avg_emb = avg_emb / norm

    # Lưu vào FAISS
    get_faiss().add(person_id, avg_emb)

    # Lưu vào MySQL
    insert_person(person_id, full_name, department, role)

    return {
        "status": "enrolled",
        "person_id": person_id,
        "full_name": full_name,
        "images_uploaded": len(uploaded_keys),
    }


# ── Recognize ─────────────────────────────────────────────────────────────────

@app.post("/recognize")
async def recognize(
    file: UploadFile = File(...),
    location: str = Form("default"),
):
    img_bytes = await file.read()

    try:
        emb = embedder.extract(img_bytes)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Lỗi xử lý ảnh: {e}")

    faiss_client = get_faiss()
    person_id, similarity = faiss_client.search(emb)

    if person_id is None:
        return {"status": "unknown", "confidence": round(similarity, 4)}

    # Lookup thông tin người trong MySQL
    person = get_person(person_id)

    # Upload snapshot lên MinIO
    now = datetime.now()
    object_name = (
        f"snapshots/{now.strftime('%Y-%m-%d')}/"
        f"{now.strftime('%H-%M-%S')}_{person_id}.jpg"
    )
    upload_bytes(img_bytes, object_name)

    # Ghi log nhận diện
    insert_recognition_log(person_id, similarity, object_name, location)

    return {
        "status": "recognized",
        "person_id": person_id,
        "full_name": person["full_name"] if person else "Unknown",
        "department": person.get("department") if person else None,
        "confidence": round(similarity, 4),
        "location": location,
        "timestamp": now.isoformat(),
    }


# ── List persons ──────────────────────────────────────────────────────────────

@app.get("/persons")
def persons():
    rows = list_persons()
    # Chuyển date → string để JSON serialize được
    result = []
    for r in rows:
        row = dict(r)
        if hasattr(row.get("register_date"), "isoformat"):
            row["register_date"] = row["register_date"].isoformat()
        result.append(row)
    return result
