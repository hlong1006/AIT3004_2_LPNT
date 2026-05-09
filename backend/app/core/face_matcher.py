# backend/app/core/face_matcher.py

from dataclasses import dataclass
from typing import Optional
from app.config import settings


@dataclass
class MatchResult:
    """Kết quả sau khi so khớp embedding."""
    matched: bool           # True nếu tìm thấy người khớp
    person_id: Optional[str]  # ID trong PostgreSQL
    name: Optional[str]     # Tên người được nhận diện
    confidence: float       # Cosine similarity score (0-1)
    message: str            # "Access granted" | "Unknown" | "No face"


class FaceMatcher:

    def __init__(self):
        # Import ở đây để tránh circular import
        try:
            from app.db.qdrant import search_vector, get_person_info
            self._search_vector = search_vector
            self._get_person_info = get_person_info
        except Exception:
            # Giúp module vẫn import được trong môi trường test tối giản.
            self._search_vector = lambda **kwargs: []
            self._get_person_info = lambda person_id: None

    def match(self, embedding: list[float]) -> MatchResult:
        """
        Nhận embedding 512D → tìm trong Qdrant
        → trả về MatchResult.
        """
        try:
            # Tìm embedding gần nhất trong Qdrant
            results = self._search_vector(
                embedding=embedding,
                top_k=1
            )

            if not results:
                return MatchResult(
                    matched=False,
                    person_id=None,
                    name=None,
                    confidence=0.0,
                    message="Không tìm thấy ai trong hệ thống"
                )

            top     = results[0]
            score   = top.score                    # cosine similarity
            user_id = top.payload.get("person_id")

            # Kiểm tra threshold
            if score < settings.ai_threshold:
                return MatchResult(
                    matched=False,
                    person_id=None,
                    name=None,
                    confidence=round(score, 4),
                    message="Không nhận ra khuôn mặt"
                )

            # Lấy thông tin người từ PostgreSQL
            person = self._get_person_info(user_id)
            if not person:
                return MatchResult(
                    matched=False,
                    person_id=user_id,
                    name=None,
                    confidence=round(score, 4),
                    message="Người dùng không tồn tại trong hệ thống"
                )

            # Kiểm tra tài khoản có active không
            if not person.get("is_active", True):
                return MatchResult(
                    matched=False,
                    person_id=user_id,
                    name=person.get("name"),
                    confidence=round(score, 4),
                    message="Tài khoản đã bị vô hiệu hóa"
                )

            return MatchResult(
                matched=True,
                person_id=user_id,
                name=person.get("name"),
                confidence=round(score, 4),
                message="Xác nhận thành công"
            )

        except Exception as e:
            print(f"[FaceMatcher] Lỗi: {e}")
            return MatchResult(
                matched=False,
                person_id=None,
                name=None,
                confidence=0.0,
                message=f"Lỗi hệ thống: {str(e)}"
            )


# Singleton
face_matcher = FaceMatcher()