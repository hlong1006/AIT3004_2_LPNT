@echo off
docker run --rm --gpus all alpine echo ok >nul 2>&1
if %errorlevel%==0 (
    echo [start] Phat hien GPU - che do GPU
    docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
) else (
    echo [start] Khong co GPU - che do CPU
    docker compose up -d --build
)
