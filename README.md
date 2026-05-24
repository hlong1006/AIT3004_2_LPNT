# Hệ Thống Nhận Diện Khuôn Mặt

Hệ thống điểm danh và kiểm soát ra vào bằng nhận diện khuôn mặt thời gian thực. Dự án được triển khai theo mô hình microservices và chạy toàn bộ bằng Docker Compose, giúp bạn khởi động hệ thống chỉ với một lệnh.

## Tính năng chính

- **Nhận diện khuôn mặt thời gian thực** tại kiosk, hiển thị kết quả ngay trên giao diện
- **Đăng ký nhân viên** bằng cách quét nhiều góc khuôn mặt để tăng độ chính xác
- **Chống giả mạo (liveness)** để phân biệt người thật với ảnh in hoặc màn hình điện thoại
- **Trang quản trị** để quản lý nhân viên, xem lịch sử ra vào kèm ảnh và điều chỉnh tham số hệ thống

## Công nghệ sử dụng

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

**Pipeline AI:** MTCNN → ArcFace (512 chiều) → Qdrant (tìm kiếm cosine + đối chiếu landmark 3D) → MiniFASNet (chống giả mạo).

## Kiến trúc hệ thống

Hệ thống được tổ chức theo tầng:

1. **Người dùng** truy cập vào giao diện Kiosk hoặc Admin
2. **Nginx** làm reverse proxy, nhận yêu cầu và chuyển tiếp
3. **Frontend** hiển thị giao diện người dùng và quản trị
4. **Backend API + lõi AI** xử lý nhận diện, xác thực và lưu trữ dữ liệu
5. **Celery/Redis** xử lý các tác vụ nền như đăng ký, lưu snapshot và backup
6. **PostgreSQL, Qdrant và MinIO** lưu trữ dữ liệu quan hệ, vector và ảnh

Kiosk gửi luồng camera tới backend qua WebSocket, còn trang quản trị gọi API qua REST. Các tác vụ nặng được đẩy vào hàng đợi Redis để worker xử lý nền.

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

## Yêu cầu hệ thống

- **Docker Desktop** phải được mở trước khi chạy
- **Git** để clone repository
- Nếu muốn dùng GPU: máy phải có **NVIDIA GPU** và Docker hỗ trợ GPU

## Cài đặt & chạy

### 1. Clone dự án

```bash
git clone <repo-url>
cd <ten-thu-muc>
```

### 2. Đảm bảo Docker Desktop đang chạy

Mở Docker Desktop trước khi thực hiện lệnh. Nếu Docker chưa sẵn sàng, compose sẽ báo lỗi hoặc bị timeout khi build image.

### 3. Chạy hệ thống

#### Cách 1 — Chạy tiêu chuẩn (tất cả máy)

```bash
docker compose up -d
```

- Hệ thống sẽ chạy ở chế độ **CPU**.
- Lần chạy đầu tiên có thể mất vài phút do build image.
- Các container sẽ được khởi động tự động và chạy nền.

#### Cách 2 — Tự động dùng GPU (nếu máy hỗ trợ)

```bash
# Windows
start.bat

# Linux / macOS
./start.sh
```

Script sẽ tự kiểm tra GPU NVIDIA và Docker hỗ trợ GPU. Nếu phù hợp, hệ thống sẽ chạy ở chế độ **GPU**; nếu không, sẽ fallback về **CPU** tự động.

### 4. Kiểm tra trạng thái

Nếu muốn kiểm tra container đang chạy:

```bash
docker compose ps
```

Nếu cần xem log:

```bash
docker compose logs -f
```

## Truy cập giao diện

| Giao diện | Địa chỉ | Ghi chú |
|-----------|---------|--------|
| Kiosk (nhận diện) | http://localhost | Dùng cho quét khuôn mặt tại kiosk |
| Quản trị (Admin) | http://localhost:5174 | Trang quản trị hệ thống |

### Tài khoản quản trị mặc định

- **Tên đăng nhập:** `admin`
- **Mật khẩu:** `admin123`

> Nên đổi mật khẩu ngay sau khi triển khai để đảm bảo an toàn.

### Nếu không mở được trang

- Đợi 1–2 phút để các container khởi động xong
- Kiểm tra lại Docker Desktop đã chạy
- Chạy `docker compose ps` để xác nhận các service đang `Up`
- Xem log bằng `docker compose logs -f`

## Cấu hình môi trường

Hệ thống **có thể chạy ngay với mặc định**, không bắt buộc tạo `.env`.

Nếu bạn muốn tùy chỉnh cấu hình, hãy sao chép `.env.example` thành `.env` và chỉnh các biến sau:

- `JWT_SECRET` — nên đổi sang chuỗi ngẫu nhiên dài trước khi dùng thật
- Các thông tin kết nối CSDL và dịch vụ khác
- Các biến liên quan đến backup như `BACKUP_HOST_DIR`, `BACKUP_RETENTION_DAYS`, `BACKUP_INCLUDE_MINIO`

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

## Sao lưu dữ liệu định kỳ

Hệ thống tự động tạo backup vào lúc **03:00 mỗi ngày** thông qua Celery Beat, sau đó chạy tác vụ dọn snapshot vào lúc **02:00**.

### Nội dung backup

| Thành phần | Nội dung backup |
|------------|-----------------|
| PostgreSQL | `postgres.dump` (pg_dump custom format) |
| Qdrant | Snapshot collection embedding |
| MinIO | Toàn bộ bucket ảnh khuôn mặt + snapshot |

### Vị trí lưu trữ

Backup được lưu trên máy host theo biến `BACKUP_HOST_DIR`. Mặc định là `./backups` trong repo.

```
<BACKUP_HOST_DIR>/
  20260521_030000/
    manifest.json
    postgres.dump
    qdrant_face_embeddings.snapshot
    minio/
      face-images/...
      snapshots/...
```

### Tùy chỉnh backup

Bạn có thể chỉnh các biến môi trường sau trong `.env`:

- `BACKUP_ENABLED` — bật/tắt backup (mặc định `true`)
- `BACKUP_HOST_DIR` — thư mục lưu backup trên máy host (mặc định `./backups`)
- `BACKUP_DIR` — đường dẫn trong container (mặc định `/backups`)
- `BACKUP_RETENTION_DAYS` — số ngày giữ bản backup (khuyến nghị `3`–`7` nếu ổ đĩa hạn chế)
- `BACKUP_INCLUDE_MINIO` — `false` để không copy ảnh vào backup, `true` để sao chép đầy đủ ảnh

### Chạy backup ngay

```bash
docker compose exec worker celery -A app.workers.celery_tasks call backup_task
# hoặc

docker compose exec worker python /scripts/run_backup.py
```

### Khôi phục từ backup

> Nên dừng traffic API trước khi khôi phục để tránh xung đột dữ liệu.

```bash
docker compose exec worker python /scripts/restore_backup.py /backups/20260521_030000 -y
```

### Xóa backup thủ công

Trên Windows, bạn có thể xóa hẳn thư mục backup hoặc xóa toàn bộ:

```powershell
Remove-Item -Recurse -Force .\backups\*
```

### Backup lên Google Drive (tùy chọn)

Nếu muốn sao lưu ngoài máy, có thể upload tự động file `facerecog_backup_*.tar.gz` lên Google Drive sau mỗi lần backup local.

1. Tạo Service Account và bật Drive API trên Google Cloud
2. Chia sẻ folder Drive cho email của Service Account (Editor)
3. Đặt JSON vào `secrets/gdrive-service-account.json`
4. Cấu hình `.env`:
   - `GOOGLE_DRIVE_ENABLED=true`
   - `GOOGLE_DRIVE_FOLDER_ID=...`

Hướng dẫn chi tiết: [docs/BACKUP_GOOGLE_DRIVE.md](docs/BACKUP_GOOGLE_DRIVE.md)

> Khuyến nghị: vẫn giữ backup local trong `backups/`; Google Drive chỉ nên dùng làm bản sao off-site.

## Dừng hệ thống

```bash
docker compose down
```

Nếu muốn xóa luôn dữ liệu đã lưu (CSDL, ảnh, volume), hãy dùng:

```bash
docker compose down -v
```

## Ghi chú

- CSDL tự khởi tạo cấu trúc bảng ở lần chạy đầu tiên, không cần bước thiết lập thủ công
- Chế độ GPU chỉ là tùy chọn tăng tốc; mọi chức năng vẫn hoạt động đầy đủ ở chế độ CPU
- Nên đổi `JWT_SECRET` và mật khẩu admin trước khi đưa hệ thống vào môi trường thật
