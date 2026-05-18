# Hệ Thống Nhận Diện Khuôn Mặt

Hệ thống điểm danh / kiểm soát ra vào bằng nhận diện khuôn mặt thời gian thực. Kiến trúc microservices, triển khai toàn bộ bằng Docker — chạy cả hệ thống chỉ với một lệnh.

## Tính năng

- **Nhận diện realtime** tại màn hình kiosk — nhận diện khuôn mặt qua webcam, hiển thị kết quả tức thì
- **Đăng ký nhân viên** bằng cách quét nhiều góc khuôn mặt
- **Chống giả mạo (liveness)** — phân biệt mặt người thật với ảnh in / màn hình điện thoại
- **Trang quản trị** — quản lý nhân viên, xem lịch sử ra vào kèm ảnh, chỉnh tham số hệ thống

## Công nghệ

| Thành phần | Công nghệ |
|------------|-----------|
| Backend | FastAPI (Python 3.10) |
| Frontend | React + Vite (2 ứng dụng: Kiosk & Admin) |
| Reverse proxy | Nginx |
| CSDL quan hệ | PostgreSQL |
| CSDL vector | Qdrant |
| Lưu trữ ảnh | MinIO |
| Hàng đợi tác vụ | Redis + Celery |
| Triển khai | Docker Compose |

**Pipeline AI:** MTCNN (phát hiện khuôn mặt) → ArcFace (trích xuất vector đặc trưng 512 chiều) → Qdrant (tìm kiếm cosine) kết hợp đối chiếu landmark 3D → MiniFASNet (chống giả mạo).

## Kiến trúc hệ thống

Hệ thống được tổ chức theo hướng phân tầng: người dùng → cổng vào (Nginx) → tầng giao diện → tầng ứng dụng (API + lõi AI) → tầng xử lý nền → tầng lưu trữ. Kiosk gửi luồng camera tới backend qua WebSocket; trang quản trị gọi REST API. Các tác vụ nặng (đăng ký khuôn mặt, lưu snapshot) được đẩy qua Redis cho Celery worker xử lý nền.

```mermaid
flowchart TB
    subgraph L1["NGƯỜI DÙNG"]
        direction LR
        EU["Người dùng cuối<br/>tại Kiosk"]
        ADM["Quản trị viên<br/>HR / Admin"]
    end
    subgraph L2["CỔNG VÀO"]
        NGINX["Nginx<br/>Reverse Proxy / Load Balancer"]
    end
    subgraph L3["TẦNG GIAO DIỆN"]
        direction LR
        KIOSK["Frontend Kiosk<br/>React + Vite"]
        ADMINUI["Frontend Quản trị<br/>React + Vite"]
    end
    subgraph L4["TẦNG ỨNG DỤNG"]
        API["Backend API — FastAPI"]
        subgraph AICORE["Lõi AI"]
            direction LR
            DET["MTCNN<br/>Phát hiện mặt"]
            EMB["ArcFace<br/>Embedding 512-D"]
            LIVE["MiniFASNet<br/>Chống giả mạo"]
        end
    end
    subgraph L5["TẦNG XỬ LÝ NỀN"]
        direction LR
        REDIS["Redis<br/>Message Broker"]
        CELERY["Celery Worker"]
        BEAT["Celery Beat<br/>tác vụ định kỳ"]
    end
    subgraph L6["TẦNG LƯU TRỮ"]
        direction LR
        PG["PostgreSQL<br/>CSDL quan hệ"]
        QDRANT["Qdrant<br/>CSDL vector"]
        MINIO["MinIO<br/>Lưu trữ ảnh"]
    end
    EU --> NGINX
    ADM --> NGINX
    NGINX --> KIOSK
    NGINX --> ADMINUI
    KIOSK -. "WebSocket (stream camera)" .-> NGINX
    ADMINUI -. "REST API" .-> NGINX
    NGINX --> API
    API --> DET
    DET --> EMB
    EMB --> LIVE
    API --> PG
    API --> QDRANT
    API --> MINIO
    API --> REDIS
    REDIS --> CELERY
    BEAT --> REDIS
    CELERY --> PG
    CELERY --> QDRANT
    CELERY --> MINIO
    classDef userL fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef gateL fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef feL fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef appL fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    classDef workL fill:#ffe4e6,stroke:#e11d48,color:#881337
    classDef storeL fill:#f1f5f9,stroke:#475569,color:#1e293b
    class EU,ADM userL
    class NGINX gateL
    class KIOSK,ADMINUI feL
    class API,DET,EMB,LIVE appL
    class REDIS,CELERY,BEAT workL
    class PG,QDRANT,MINIO storeL
```

## Yêu cầu

- Docker Desktop 

## Cài đặt & Chạy

Clone dự án:

```bash
git clone <repo-url>
cd <ten-thu-muc>
```

### Cách 1 — Tiêu chuẩn (chạy trên mọi máy)

```bash
docker compose up -d
```

Hệ thống chạy ở chế độ CPU. Lần chạy đầu tiên sẽ mất vài phút để build image.

### Cách 2 — Tự động dùng GPU (máy có GPU NVIDIA)

```bash
# Windows
start.bat

# Linux / macOS
./start.sh
```

Script tự dò GPU: nếu máy có GPU NVIDIA và Docker hỗ trợ GPU thì bật chế độ GPU (nhanh hơn), nếu không thì tự chạy CPU. Không cần thao tác hay lựa chọn gì thêm.

## Truy cập

| Giao diện | Địa chỉ |
|-----------|---------|
| Kiosk (nhận diện) | http://localhost |
| Quản trị (Admin) | http://localhost:5174 |

Tài khoản quản trị mặc định: **admin** / **admin123**

## Cấu hình

Các tham số (JWT secret, thông tin kết nối CSDL, ...) được quản lý qua biến môi trường.

- Hệ thống **chạy được ngay** với giá trị mặc định — không bắt buộc tạo `.env`.
- Để tùy chỉnh: sao chép `.env.example` thành `.env` rồi chỉnh giá trị. Nên đổi `JWT_SECRET` thành một chuỗi ngẫu nhiên dài trước khi dùng thật.

## Cấu trúc dự án

```
.
├── backend/                # Dịch vụ FastAPI + lõi AI
├── frontend-user/          # Giao diện Kiosk (nhận diện)
├── frontend-admin/         # Giao diện quản trị
├── nginx/                  # Cấu hình reverse proxy
├── models/                 # Trọng số mô hình AI (best_model.pth)
├── dataset/                # Dữ liệu ảnh khuôn mặt (raw + processed)
├── scripts/                # Scripts tiện ích (thu thập ảnh, tiền xử lý)
├── docs/                   # Tài liệu thiết kế hệ thống
├── docker-compose.yml      # Cấu hình triển khai (chế độ CPU)
├── docker-compose.gpu.yml  # Lớp phủ tùy chọn cho chế độ GPU
├── start.bat / start.sh    # Script khởi động tự dò GPU
└── .env.example            # Mẫu biến môi trường
```

## Dừng hệ thống

```bash
docker compose down
```

Thêm cờ `-v` nếu muốn xóa luôn dữ liệu (CSDL, ảnh đã lưu): `docker compose down -v`.

## Ghi chú

- CSDL tự khởi tạo cấu trúc bảng ở lần chạy đầu tiên — không cần bước thiết lập thủ công.
- Chế độ GPU chỉ là tùy chọn tăng tốc; mọi chức năng hoạt động đầy đủ ở chế độ CPU.
