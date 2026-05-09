import io
import os
from abc import ABC, abstractmethod

import numpy as np


class EmbedderInterface(ABC):
    @abstractmethod
    def extract(self, image_bytes: bytes) -> np.ndarray:
        """Trả về vector 512-D đã L2-normalize."""
        pass


class DeepFaceEmbedder(EmbedderInterface):
    """Default. Dùng DeepFace ArcFace pre-trained."""

    def extract(self, image_bytes: bytes) -> np.ndarray:
        from deepface import DeepFace
        from PIL import Image

        # DeepFace.represent nhận path hoặc numpy array
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_array = np.array(img)

        result = DeepFace.represent(
            img_path=img_array,
            model_name="ArcFace",
            enforce_detection=False,  # bỏ qua lỗi nếu không detect được face
        )
        embedding = np.array(result[0]["embedding"], dtype=np.float32)

        # L2 normalize
        norm = np.linalg.norm(embedding)
        if norm > 0:
            embedding = embedding / norm
        return embedding


class CustomEmbedder(EmbedderInterface):
    """Placeholder cho model nhóm tự train.

    HƯỚNG DẪN SWAP:
    1. Copy file .pth vào data/models/backbone.pth
    2. Paste class definition của model vào backend/models/backbone_arch.py
    3. Implement __init__ load checkpoint, extract chạy inference
    4. Set env EMBEDDER_TYPE=custom trong docker-compose.yml
    """

    def extract(self, image_bytes: bytes) -> np.ndarray:
        raise NotImplementedError("Chưa implement, chờ training xong")


def get_embedder() -> EmbedderInterface:
    """Chọn embedder dựa vào env var EMBEDDER_TYPE (default: deepface)."""
    embedder_type = os.getenv("EMBEDDER_TYPE", "deepface").lower()
    if embedder_type == "custom":
        return CustomEmbedder()
    return DeepFaceEmbedder()
