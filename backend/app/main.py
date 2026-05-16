# backend/app/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import settings
from app.api.routes import auth, enrollment, recognition, admin


# ── Startup / Shutdown ──
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Chạy khi khởi động và tắt server."""

    # ── STARTUP ──
    print("[Startup] Khởi động hệ thống...")

    # 1. Kết nối PostgreSQL
    from app.db.postgres import Base, engine, ensure_default_admin
    Base.metadata.create_all(bind=engine)
    ensure_default_admin()
    print("[Startup] PostgreSQL")

    # 2. Khởi tạo Qdrant collection
    from app.db.qdrant import init_collection
    init_collection()
    print("[Startup] Qdrant")

    # 3. Khởi tạo MinIO buckets
    from app.db.minio import ensure_bucket_exists
    ensure_bucket_exists(settings.minio_bucket_faces)
    ensure_bucket_exists(settings.minio_bucket_snapshots)
    print("[Startup] MinIO")

    # 4. Load AI models (warm up)
    from app.core.face_detector import face_detector
    from app.core.face_embedder import get_face_embedder

    get_face_embedder()
    print("[Startup] AI Models")

    print("[Startup] Hệ thống sẵn sàng")

    yield

    # ── SHUTDOWN ──
    print("[Shutdown] Đang tắt hệ thống...")


# ── Khởi tạo FastAPI ──
app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Hệ thống nhận diện khuôn mặt thời gian thực",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)


# ── CORS ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Include Routers ──
app.include_router(auth.router)
app.include_router(enrollment.router)
app.include_router(recognition.router)
app.include_router(admin.router)


# ── Health check ──
@app.get("/api/health")
def health_check():
    return {
        "status":  "ok",
        "version": "1.0.0",
        "app":     settings.app_name
    }