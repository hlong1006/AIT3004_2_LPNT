# Hệ Thống Nhận Diện Khuôn Mặt (Face Recognition System)

Tài liệu này cung cấp cái nhìn toàn cảnh về kiến trúc hệ thống và hướng dẫn chi tiết nhiệm vụ, nội dung cần code cho **toàn bộ các file** trong dự án. Hệ thống được thiết kế theo chuẩn Microservices, sẵn sàng cho môi trường Production.

---

## 1. Cấu trúc Triển khai & Cổng giao tiếp (DevOps & Proxy)

*   **`docker-compose.yml`**
    *   **Nhiệm vụ:** Orchestrate (điều phối) toàn bộ hệ thống. Chạy toàn bộ hạ tầng chỉ với một lệnh.
    *   **Nội dung code:** Cấu hình các services: `postgres` (DB), `qdrant` (Vector DB), `minio` (Object Storage), `redis` (Broker), `backend` (FastAPI), `frontend-user`, `frontend-admin`, và `nginx`. Định nghĩa Network và Volumes để lưu trữ dữ liệu vĩnh viễn (persistent).

*   **`nginx/nginx.conf`**
    *   **Nhiệm vụ:** Reverse proxy và Load balancer. Cổng giao tiếp duy nhất ra internet.
    *   **Nội dung code:** Điều hướng request: `/api` trỏ về Backend, `/admin` trỏ về Frontend-Admin, `/` trỏ về Frontend-User. Bắt buộc cấu hình header cho phép WebSocket (`Upgrade: websocket`, `Connection: Upgrade`) để stream camera mượt mà.

---

## 2. Dịch vụ Backend (FastAPI Service)

### Cấu hình cơ sở & Khởi chạy
*   **`backend/Dockerfile`**
    *   **Nhiệm vụ:** Đóng gói ứng dụng Backend thành Docker Image.
    *   **Nội dung code:** Cài đặt Python 3.10+, copy source code, chạy lệnh `pip install -r requirements.txt`. Có thể cần cài đặt thêm thư viện C++ cho OpenCV (`libgl1-mesa-glx`).
*   **`backend/requirements.txt`**
    *   **Nhiệm vụ:** Quản lý các thư viện phụ thuộc.
    *   **Nội dung code:** Khai báo: `fastapi`, `uvicorn`, `sqlalchemy`, `qdrant-client`, `minio`, `deepface`, `opencv-python`, `celery`, `redis`, `python-multipart`, v.v.
*   **`backend/app/config.py`**
    *   **Nhiệm vụ:** Quản lý các biến môi trường (Environment Variables).
    *   **Nội dung code:** Sử dụng `pydantic-settings` để load cấu hình từ file `.env` (DB_URL, QDRANT_HOST, MINIO_ACCESS_KEY, JWT_SECRET, AI_THRESHOLD).
*   **`backend/app/main.py`**
    *   **Nhiệm vụ:** Điểm khởi chạy (Entry point) của ứng dụng FastAPI.
    *   **Nội dung code:** Khởi tạo `FastAPI()`, thiết lập `CORSMiddleware`, kết nối Database (startup event), và dùng `app.include_router()` để nạp tất cả các router trong thư mục API.

### Database Clients (`backend/app/db/`)
*   **`postgres.py`**
    *   **Nhiệm vụ:** Quản lý dữ liệu quan hệ (Relational DB).
    *   **Nội dung code:** Cấu hình SQLAlchemy. Định nghĩa các Model: `Employee` (id, name, code, is_active), `AccessLog` (id, emp_id, timestamp, image_url, status).
*   **`qdrant.py`**
    *   **Nhiệm vụ:** Kết nối Qdrant Vector Database.
    *   **Nội dung code:** Khởi tạo `QdrantClient`. Viết hàm tạo Collection `faces` với `size=512` và `distance=Cosine`. Các hàm `upsert_vector` và `search_vector`.
*   **`minio.py`**
    *   **Nhiệm vụ:** Client kết nối MinIO (Object Storage).
    *   **Nội dung code:** Khởi tạo kết nối bằng `minio-python`. Hàm `ensure_bucket_exists` (tạo thùng chứa ảnh). Các hàm `upload_image` (trả về URL) và `get_image_url`.

### Lõi Trí Tuệ Nhân Tạo (`backend/app/core/`)
*   **`face_detector.py`**
    *   **Nhiệm vụ:** Quét ảnh, tìm và cắt khuôn mặt.
    *   **Nội dung code:** Class `FaceDetector` gọi RetinaFace/MediaPipe. Trả về tọa độ `[x, y, w, h]` và thực hiện crop/align khuôn mặt.
*   **`face_embedder.py`**
    *   **Nhiệm vụ:** Trích xuất đặc trưng khuôn mặt (Embedding).
    *   **Nội dung code:** Load weights `best_model.pth`. Nhận ảnh đã xử lý từ detector, chạy qua mạng FaceNet/ArcFace và trả về Vector Float 512D.
*   **`face_matcher.py`**
    *   **Nhiệm vụ:** So sánh vector để tìm định danh.
    *   **Nội dung code:** Nhận vector 512D $\rightarrow$ Truy vấn `qdrant.py` $\rightarrow$ Áp dụng ngưỡng an toàn (ví dụ > 0.6) $\rightarrow$ Trả về `employee_id` hoặc "Unknown".
*   **`liveness.py`**
    *   **Nhiệm vụ:** Thuật toán chống giả mạo khuôn mặt (Anti-spoofing).
    *   **Nội dung code:** Phân tích texture ảnh hoặc chuỗi frame để phân biệt mặt người thật và ảnh in/màn hình điện thoại. Trả về True/False.

### Backend APIs (`backend/app/api/routes/`)
*   **`auth.py`:** API Login/Logout sinh token JWT cho quản trị viên (Admin).
*   **`recognition.py`:** API `@app.websocket("/ws")`. Duy trì kết nối realtime, nhận stream frame, gọi Lõi AI xử lý và trả về JSON chứa tọa độ hộp + Tên NV.
*   **`enrollment.py`:** API `POST /api/enroll`. Nhận dữ liệu NV + ảnh upload. Cắt mặt $\rightarrow$ Nhúng Vector $\rightarrow$ Lưu DB $\rightarrow$ Lưu Qdrant $\rightarrow$ Upload MinIO.
*   **`admin.py`:** Bộ API CRUD (Create, Read, Update, Delete) chuẩn RESTful để quản lý người dùng và xem logs chấm công.

### Business Logic & Workers (`backend/app/services/` & `backend/app/workers/`)
*   **`enrollment_service.py` & `recognition_service.py`:** Tách biệt logic nghiệp vụ khỏi API Router. Hàm tổng hợp chuỗi hành động AI $\rightarrow$ DB.
*   **`log_service.py`:** Logic chuyên trách lưu lịch sử quét mặt vào Postgres và upload ảnh snapshot lên MinIO.
*   **`celery_tasks.py`:** Các tác vụ chạy ngầm dùng Celery + Redis: Gửi báo cáo chấm công cuối ngày, dọn dẹp ảnh rác, tối ưu (re-index) lại Qdrant.

### Unit Tests (`backend/tests/`)
*   **`test_detection.py` & `test_recognition.py`:** Các file viết code bằng `pytest` để giả lập truyền ảnh vào Lõi AI nhằm đảm bảo hệ thống không bị lỗi sau mỗi lần cập nhật code.

---

## 3. Frontend Người Dùng (`frontend-user/`)
*Ứng dụng hiển thị tại thiết bị ở cổng kiểm soát.*

*   **`Dockerfile`:** Build project React bằng Vite, serve tĩnh bằng Nginx nhẹ.
*   **`src/App.jsx`:** Component cha quản lý layout của màn hình nhận diện.
*   **`src/components/CameraStream.jsx`:** (Quan trọng nhất) Tự động kích hoạt webcam, vẽ khung `<canvas>`. Lấy frame gửi qua WebSocket liên tục tới Backend. Nhận phản hồi và vẽ Bounding Box xanh (Khớp) hoặc đỏ (Unknown) lên video trực tiếp.
*   **`src/components/RecognitionResult.jsx`:** Popup hoặc góc màn hình báo hiệu lớn (Dấu Check Xanh + "Xin chào [Tên]") mỗi khi nhận diện thành công.
*   **`src/components/AccessLog.jsx`:** Danh sách real-time bên phải màn hình hiển thị những nhân sự vừa quẹt mặt thành công.

---

## 4. Frontend Quản Trị (`frontend-admin/`)
*Dashboard dành cho bộ phận Hành chính Nhân sự.*

*   **`Dockerfile`:** Tương tự frontend-user, build cho môi trường admin.
*   **`src/App.jsx`:** Quản lý Layout chung (Sidebar, Header, Routing bằng `react-router-dom`).
*   **`src/pages/Users.jsx`:** Màn hình bảng (DataGrid) hiển thị danh sách nhân sự hiện có. Có nút Sửa/Xóa/Block nhân viên. Gọi API lấy dữ liệu từ `admin.py`.
*   **`src/pages/Enrollment.jsx`:** Form thêm mới nhân sự. Có ô nhập Tên, Mã NV và khu vực Upload ảnh. Ấn Submit $\rightarrow$ Gọi API `enrollment.py`.
*   **`src/pages/AccessLogs.jsx`:** Bảng lịch sử ra vào. Cho phép lọc theo ngày, theo nhân viên. Lấy link ảnh từ MinIO để hiển thị "Bằng chứng quẹt mặt".
*   **`src/pages/Settings.jsx`:** Form thay đổi các tham số hệ thống. Gọi API cập nhật AI Threshold (độ khó của Face Matcher), bật/tắt chống giả mạo (Liveness).

---

## 5. Dữ liệu & Tiện Ích Khác (Dataset, Models, Scripts)

*   **`dataset/raw/` & `dataset/processed/`:** Thư mục cục bộ (trên máy dev) dùng để chứa ảnh thô tải về, và ảnh sau khi đã qua bước căn chỉnh (align) cắt mặt để chuẩn bị train model.
*   **`models/arcface/` & `models/retinaface/`:** Nơi lưu trữ file trọng số mạng nơ-ron (.pth, .onnx) đã được pre-train để map vào Backend container chạy inference.
*   **`scripts/collect_faces.py`:** Script Python ngắn chạy để tự động bật webcam máy tính, bắt và lưu 100 frame khuôn mặt giúp thu thập data làm test-set một cách nhanh chóng.
*   **`scripts/preprocess.py`:** Công cụ tự động duyệt qua thư mục `dataset/raw/`, gọi `face_detector` cắt mặt và lưu vào thư mục `processed/`.
*   **`scripts/seed_db.py`:** Chạy 1 lần duy nhất khi khởi tạo hệ thống trắng. Script này giả lập gọi API tạo 10 nhân viên mẫu, chèn thông tin vào Postgres, upload ảnh lên MinIO và sinh vector đưa vào Qdrant để có data test ngay lập tức.
*   **`docs/architecture.png` & `docs/README.md`:** Hình ảnh sơ đồ luồng dữ liệu (draw.io/excalidraw) và chính file README này để developer sau đọc hiểu dự án.