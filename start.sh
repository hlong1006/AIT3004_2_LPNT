#!/usr/bin/env bash
if docker run --rm --gpus all alpine echo ok >/dev/null 2>&1; then
    echo "[start] Phat hien GPU - che do GPU"
    docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
else
    echo "[start] Khong co GPU - che do CPU"
    docker compose up -d --build
fi
