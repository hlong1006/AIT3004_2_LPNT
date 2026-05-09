from __future__ import annotations

import os
from pathlib import Path

import cv2
import numpy as np


class FaceDetector:
    """
    Detector priority:
    1) YuNet (OpenCV DNN, very fast on CPU)
    2) Haar cascade fallback when YuNet model is not available
    """

    def __init__(self) -> None:
        self.backend = "haar"
        self.yunet = None
        self.haar = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        )
        self._init_yunet()

    def detect(self, frame: np.ndarray) -> list[tuple[int, int, int, int]]:
        if frame is None or frame.size == 0:
            return []

        if self.backend == "yunet" and self.yunet is not None:
            return self._detect_with_yunet(frame)
        return self._detect_with_haar(frame)

    def _init_yunet(self) -> None:
        model_path = os.getenv("YUNET_MODEL_PATH", "").strip()
        if not model_path:
            return

        model_file = Path(model_path)
        if not model_file.exists():
            return

        if not hasattr(cv2, "FaceDetectorYN_create"):
            return

        self.yunet = cv2.FaceDetectorYN_create(
            str(model_file),
            "",
            (320, 320),
            score_threshold=0.7,
            nms_threshold=0.3,
            top_k=5000,
        )
        self.backend = "yunet"

    def _detect_with_yunet(self, frame: np.ndarray) -> list[tuple[int, int, int, int]]:
        h, w = frame.shape[:2]
        self.yunet.setInputSize((w, h))
        _, detections = self.yunet.detect(frame)

        if detections is None:
            return []

        boxes: list[tuple[int, int, int, int]] = []
        for det in detections:
            x, y, bw, bh = det[:4]
            boxes.append((int(x), int(y), int(bw), int(bh)))
        return boxes

    def _detect_with_haar(self, frame: np.ndarray) -> list[tuple[int, int, int, int]]:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        detections = self.haar.detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60)
        )
        return [(int(x), int(y), int(w), int(h)) for (x, y, w, h) in detections]