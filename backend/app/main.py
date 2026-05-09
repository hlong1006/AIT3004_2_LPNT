from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.recognition import router as recognition_router

app = FastAPI(title="Face Recognition API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recognition_router, prefix="/api")


@app.get("/healthz")
def healthcheck() -> dict:
    return {"status": "ok"}