import os
import io
from minio import Minio
from minio.error import S3Error

BUCKET_NAME = "face-recognition"

_minio_instance: Minio | None = None


def get_minio() -> Minio:
    """Singleton MinIO client. Tự tạo bucket nếu chưa có."""
    global _minio_instance
    if _minio_instance is None:
        endpoint = os.getenv("MINIO_ENDPOINT", "localhost:9000")
        access_key = os.getenv("MINIO_ACCESS_KEY", "minioadmin")
        secret_key = os.getenv("MINIO_SECRET_KEY", "minioadmin123")
        _minio_instance = Minio(
            endpoint,
            access_key=access_key,
            secret_key=secret_key,
            secure=False,
        )
        _ensure_bucket(_minio_instance)
    return _minio_instance


def _ensure_bucket(client: Minio) -> None:
    """Tạo bucket face-recognition nếu chưa tồn tại."""
    try:
        if not client.bucket_exists(BUCKET_NAME):
            client.make_bucket(BUCKET_NAME)
    except S3Error as e:
        raise RuntimeError(f"Không thể tạo bucket MinIO: {e}") from e


def upload_bytes(data: bytes, object_name: str, content_type: str = "image/jpeg") -> str:
    """Upload raw bytes lên MinIO. Trả về object_name."""
    client = get_minio()
    client.put_object(
        BUCKET_NAME,
        object_name,
        io.BytesIO(data),
        length=len(data),
        content_type=content_type,
    )
    return object_name


def upload_file(local_path: str, object_name: str) -> str:
    """Upload file từ disk lên MinIO. Trả về object_name."""
    client = get_minio()
    client.fput_object(BUCKET_NAME, object_name, local_path)
    return object_name


def get_object_url(object_name: str) -> str:
    """Tạo presigned URL 7 ngày để xem ảnh."""
    from datetime import timedelta
    client = get_minio()
    return client.presigned_get_object(BUCKET_NAME, object_name, expires=timedelta(days=7))
