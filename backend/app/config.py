# backend/app/config.py

from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):

    # ── PostgreSQL ──
    postgres_host: str = "postgres"
    postgres_port: int = 5432
    postgres_db: str   = "facerecog"
    postgres_user: str = "admin"
    postgres_password: str = "password"

    @property
    def database_url(self) -> str:
        return (
            f"postgresql://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    # ── Redis ──
    redis_host: str = "redis"
    redis_port: int = 6379

    @property
    def redis_url(self) -> str:
        return f"redis://{self.redis_host}:{self.redis_port}/0"

    # ── MinIO ──
    minio_endpoint: str        = "minio:9000"
    minio_access_key: str      = "minioadmin"
    minio_secret_key: str      = "minioadmin123"
    minio_bucket_faces: str    = "face-images"
    minio_bucket_snapshots: str = "snapshots"
    minio_secure: bool         = False

    # ── Qdrant ──
    qdrant_host: str       = "qdrant"
    qdrant_port: int       = 6333
    qdrant_collection: str = "face_embeddings"

    # ── AI Model ──
    model_path: str        = "/app/models/best_model.pth"
    embedding_size: int    = 512
    ai_threshold: float    = 0.5    #(0.55)
    liveness_enabled: bool = True

    # ── JWT ──
    jwt_secret: str         = "your-secret-key-here"
    jwt_algorithm: str      = "HS256"
    jwt_expire_minutes: int = 60 * 24  # 1 ngày

    # ── App ──
    app_name: str  = "Face Recognition System"
    debug: bool    = False
    cors_origins: list[str] = [
        "http://localhost",
        "http://localhost:80",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://localhost:3000",
        "http://localhost:3001",
    ]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()