import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.deepfake import router as deepfake_router
from app.routes.news import router as news_router
from app.routes.job_fraud import router as job_fraud_router
from app.routes.auth import router as auth_router
from app.routes.history import router as history_router
from app.routes.admin import router as admin_router
from app.routes.url_detection import router as url_router
from app.routes.email_detection import router as email_router
from app.routes.dashboard import router as dashboard_routes

from app.database import Base, engine
from app import models  # noqa: F401 — must be imported so its tables
                         # register on Base.metadata before create_all()

app = FastAPI(
    title="Reality Check AI API",
    version="1.0.0"
)

_raw_origins = os.getenv("CORS_ORIGINS", "*").strip()
_allow_origins = [
    origin.strip().rstrip("/")
    for origin in _raw_origins.split(",")
    if origin.strip()
] or ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allow_origins,
    allow_credentials="*" not in _allow_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    # Creates any tables that don't exist yet (users, analysis_records).
    # Safe to run on every startup — it never touches tables that
    # already exist.
    Base.metadata.create_all(bind=engine)

app.include_router(
    dashboard_routes, 
    prefix="/api/dashboard", 
    tags=["Dashboard"]
)
app.include_router(
    deepfake_router,
    prefix="/api/deepfake",
    tags=["Deepfake Detection"]
)

app.include_router(
    news_router,
    prefix="/api/news",
    tags=["News Detection"]
)

app.include_router(
    job_fraud_router,
    prefix="/api/job-fraud",
    tags=["Job Fraud"]
)

app.include_router(
    url_router, 
    prefix="/api/url", 
    tags=["URL Detection"]
)

app.include_router(
    email_router, 
    prefix="/api/email", 
    tags=["Email Detection"]
)

app.include_router(
    auth_router,
    prefix="/api/auth",
    tags=["Auth"]
)

app.include_router(
    history_router,
    prefix="/api/history",
    tags=["History"]
)

app.include_router(
    admin_router,
    prefix="/api/admin",
    tags=["Admin"]
)


@app.get("/")
def root():
    return {
        "message": "Reality Check Backend Running"
    }


@app.get("/health")
@app.get("/api/health")
def health_check():
    return {"status": "ok"}