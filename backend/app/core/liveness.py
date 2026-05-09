# backend/app/core/liveness.py

import cv2
import numpy as np
from dataclasses import dataclass
from app.config import settings


@dataclass
class LivenessResult:
    """Kết quả kiểm tra liveness."""
    is_live: bool       # True = mặt thật, False = ảnh giả
    score: float        # 0.0 - 1.0 (càng cao càng thật)
    message: str        # Mô tả kết quả


class LivenessDetector:
    """
    Anti-spoofing đơn giản dựa trên phân tích texture.
    Dùng LBP (Local Binary Pattern) để phân biệt
    mặt người thật vs ảnh in / màn hình điện thoại.
    """

    def __init__(self, threshold: float = 0.5):
        self.threshold = threshold

    def check(self, face_array: np.ndarray) -> LivenessResult:
        """
        Nhận ảnh khuôn mặt đã crop (numpy BGR 112x112)
        → trả về LivenessResult.
        """
        # Nếu tắt liveness trong config thì bỏ qua
        if not settings.liveness_enabled:
            return LivenessResult(
                is_live=True,
                score=1.0,
                message="Liveness check tắt"
            )

        try:
            score = self._compute_liveness_score(face_array)

            if score >= self.threshold:
                return LivenessResult(
                    is_live=True,
                    score=round(score, 4),
                    message="Khuôn mặt thật"
                )
            else:
                return LivenessResult(
                    is_live=False,
                    score=round(score, 4),
                    message="Phát hiện ảnh giả / màn hình"
                )

        except Exception as e:
            print(f"[LivenessDetector] Lỗi: {e}")
            # Nếu lỗi thì cho qua để không block hệ thống
            return LivenessResult(
                is_live=True,
                score=0.0,
                message=f"Lỗi kiểm tra: {str(e)}"
            )

    def _compute_liveness_score(self, face_array: np.ndarray) -> float:
        """
        Tính liveness score bằng LBP texture analysis.

        Ý tưởng:
        - Mặt người thật → texture phức tạp, gradient đa dạng
        - Ảnh in / màn hình → texture đều, ít biến đổi, có moire pattern
        """
        # Convert sang grayscale
        gray = cv2.cvtColor(face_array, cv2.COLOR_BGR2GRAY)

        # ── Phương pháp 1: Laplacian variance (độ sắc nét) ──
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        # Ảnh in thường có blur / moire → variance thấp
        sharpness_score = min(laplacian_var / 500.0, 1.0)

        # ── Phương pháp 2: LBP texture ──
        lbp_score = self._lbp_score(gray)

        # ── Phương pháp 3: Gradient diversity ──
        grad_score = self._gradient_diversity(gray)

        # Kết hợp 3 phương pháp (weighted average)
        final_score = (
            sharpness_score * 0.3 +
            lbp_score       * 0.4 +
            grad_score      * 0.3
        )

        return float(final_score)

    def _lbp_score(self, gray: np.ndarray) -> float:
        """
        LBP (Local Binary Pattern) — đo độ đa dạng texture.
        Mặt thật có phân bố LBP đều, ảnh giả thường lệch.
        """
        h, w  = gray.shape
        lbp   = np.zeros_like(gray)
        for i in range(1, h - 1):
            for j in range(1, w - 1):
                center   = gray[i, j]
                code     = 0
                neighbors = [
                    gray[i-1, j-1], gray[i-1, j], gray[i-1, j+1],
                    gray[i,   j+1],
                    gray[i+1, j+1], gray[i+1, j], gray[i+1, j-1],
                    gray[i,   j-1],
                ]
                for bit, neighbor in enumerate(neighbors):
                    if neighbor >= center:
                        code |= (1 << bit)
                lbp[i, j] = code

        # Tính histogram của LBP
        hist, _ = np.histogram(lbp, bins=256, range=(0, 256))
        hist    = hist.astype(float) / hist.sum()

        # Entropy của histogram — càng cao càng đa dạng texture
        entropy = -np.sum(hist[hist > 0] * np.log2(hist[hist > 0]))
        # Normalize về 0-1 (max entropy của 256 bins = 8)
        return min(entropy / 8.0, 1.0)

    def _gradient_diversity(self, gray: np.ndarray) -> float:
        """
        Đo độ đa dạng của gradient direction.
        Mặt thật có gradient đa hướng,
        ảnh in thường bị nén → gradient đơn điệu.
        """
        sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)

        # Gradient direction
        angles   = np.arctan2(sobely, sobelx) * 180 / np.pi
        hist, _  = np.histogram(angles, bins=36, range=(-180, 180))
        hist     = hist.astype(float) / (hist.sum() + 1e-6)

        entropy  = -np.sum(hist[hist > 0] * np.log2(hist[hist > 0]))
        return min(entropy / np.log2(36), 1.0)


# Singleton
liveness_detector = LivenessDetector(threshold=0.5)