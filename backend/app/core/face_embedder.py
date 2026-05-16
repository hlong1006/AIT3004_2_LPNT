# backend/app/core/face_embedder.py

from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import models, transforms

from app.config import settings


class FaceNet(nn.Module):
    """Khớp kiến trúc lúc train (features + fc + bn)."""

    def __init__(self, embedding_size: int = 512):
        super().__init__()
        resnet = models.resnet50(weights=None)
        self.features = nn.Sequential(*list(resnet.children())[:-1])
        self.fc = nn.Linear(2048, embedding_size)
        self.bn = nn.BatchNorm1d(embedding_size)

    def forward(self, x):
        x = self.features(x)
        x = torch.flatten(x, 1)
        x = self.fc(x)
        x = self.bn(x)
        return F.normalize(x, p=2, dim=1)


class FaceEmbedder:

    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = self._load_model()
        self.transform = transforms.Compose([
            transforms.Resize((112, 112)),
            transforms.ToTensor(),
            transforms.Normalize([0.5] * 3, [0.5] * 3),
        ])
        print(f"[FaceEmbedder] Dùng: {self.device}")

    def _load_model(self) -> FaceNet:
        model_path = Path(settings.model_path)
        if not model_path.is_file():
            raise FileNotFoundError(
                f"Không tìm thấy model tại {model_path}. "
                "Đặt file best_model.pth vào backend/models/"
            )

        model = FaceNet(settings.embedding_size)
        state_dict = torch.load(model_path, map_location=self.device, weights_only=False)
        model.load_state_dict(state_dict, strict=True)
        model.to(self.device)
        model.eval()
        print(f"[FaceEmbedder] Loaded model từ {model_path}")
        return model

    def get_embedding(self, face_array: np.ndarray) -> list[float]:
        rgb = cv2.cvtColor(face_array, cv2.COLOR_BGR2RGB)
        pil = Image.fromarray(rgb)
        tensor = self.transform(pil).unsqueeze(0).to(self.device)

        with torch.no_grad():
            embedding = self.model(tensor)

        return embedding[0].cpu().tolist()


_embedder_instance: FaceEmbedder | None = None


def get_face_embedder() -> FaceEmbedder:
    global _embedder_instance
    if _embedder_instance is None:
        _embedder_instance = FaceEmbedder()
    return _embedder_instance


class _FaceEmbedderProxy:
    """Trì hoãn load model đến lần gọi đầu — tránh crash lúc import module."""

    def get_embedding(self, face_array: np.ndarray) -> list[float]:
        return get_face_embedder().get_embedding(face_array)


face_embedder = _FaceEmbedderProxy()
