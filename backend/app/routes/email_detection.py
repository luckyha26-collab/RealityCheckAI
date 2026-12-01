import asyncio

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.history_service import save_analysis_record
from app.models import User
from app.routes.url_detection import history_payload
from app.services.email_analysis_service import analyze_email
from app.url_email_config import settings


router = APIRouter()


@router.post("/analyze")
async def analyze_email_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    if not file.filename or not file.filename.lower().endswith(".eml"):
        raise HTTPException(
            status_code=400,
            detail="Please upload an .eml email file.",
        )

    data = await file.read()

    if not data:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(data) > settings.max_email_bytes:
        raise HTTPException(
            status_code=413,
            detail=(
                "The email file is too large "
                f"(maximum {settings.max_email_bytes // 1_000_000} MB)."
            ),
        )

    result = await analyze_email(data, settings.max_urls_per_email)

    if not result.get("success", True):
        raise HTTPException(
            status_code=400,
            detail=(
                "Could not read that email safely: "
                f"{result.get('error') or 'unknown error'}"
            ),
        )

    label = (result.get("subject") or file.filename or "Email")[:255]

    await asyncio.to_thread(
        save_analysis_record,
        db,
        current_user.id,
        "email",
        history_payload(result),
        label,
    )

    return result