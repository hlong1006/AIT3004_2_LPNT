import os
import pickle
import numpy as np
import faiss

# Đường dẫn persist ra disk (override bằng env var)
INDEX_PATH = os.getenv("FAISS_INDEX", "/app/data/faiss/face_index.faiss")
IDS_PATH = os.getenv("FAISS_IDS", "/app/data/faiss/person_ids.pkl")
DIMENSION = 512


class FaissClient:
    """Quản lý FAISS IndexFlatIP (inner product = cosine sau L2-normalize)."""

    def __init__(self):
        self.index: faiss.IndexFlatIP
        self.person_ids: list[str]
        self._load_or_create()

    def _load_or_create(self) -> None:
        """Load index từ disk; nếu chưa có thì tạo mới rỗng."""
        if os.path.exists(INDEX_PATH) and os.path.exists(IDS_PATH):
            self.index = faiss.read_index(INDEX_PATH)
            with open(IDS_PATH, "rb") as f:
                self.person_ids = pickle.load(f)
        else:
            self.index = faiss.IndexFlatIP(DIMENSION)
            self.person_ids = []

    def _persist(self) -> None:
        """Ghi index + id list ra disk sau mỗi thay đổi."""
        os.makedirs(os.path.dirname(INDEX_PATH), exist_ok=True)
        faiss.write_index(self.index, INDEX_PATH)
        with open(IDS_PATH, "wb") as f:
            pickle.dump(self.person_ids, f)

    def add(self, person_id: str, embedding: np.ndarray) -> None:
        """Thêm 1 vector 512-D đã L2-normalize vào index rồi persist."""
        vec = embedding.reshape(1, -1).astype(np.float32)
        self.index.add(vec)
        self.person_ids.append(person_id)
        self._persist()

    def search(
        self, embedding: np.ndarray, threshold: float = 0.5
    ) -> tuple[str | None, float]:
        """
        Tìm người giống nhất.
        Trả về (person_id, similarity) hoặc (None, sim) nếu dưới ngưỡng.
        """
        if self.index.ntotal == 0:
            return None, 0.0

        vec = embedding.reshape(1, -1).astype(np.float32)
        similarities, indices = self.index.search(vec, k=1)
        sim = float(similarities[0][0])
        idx = int(indices[0][0])

        if sim >= threshold and 0 <= idx < len(self.person_ids):
            return self.person_ids[idx], sim
        return None, sim

    def remove_person(self, person_id: str) -> int:
        """Xóa tất cả vector của person_id (dùng reconstruct + rebuild). Trả về số vector đã xóa."""
        indices_to_keep = [i for i, pid in enumerate(self.person_ids) if pid != person_id]
        removed = len(self.person_ids) - len(indices_to_keep)
        if removed == 0:
            return 0

        # Rebuild index giữ lại các vector không bị xóa
        new_index = faiss.IndexFlatIP(DIMENSION)
        new_ids = []
        for i in indices_to_keep:
            vec = np.zeros((1, DIMENSION), dtype=np.float32)
            self.index.reconstruct(i, vec[0])
            new_index.add(vec)
            new_ids.append(self.person_ids[i])

        self.index = new_index
        self.person_ids = new_ids
        self._persist()
        return removed


# Singleton dùng chung toàn app
_faiss_client: FaissClient | None = None


def get_faiss() -> FaissClient:
    global _faiss_client
    if _faiss_client is None:
        _faiss_client = FaissClient()
    return _faiss_client
