import asyncio
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.history_service import save_analysis_record
from app.models import User
from app.services.url_scan_service import analyze_url_input
from app.url_email_config import settings


router = APIRouter()


class URLRequest(BaseModel):
    url: str = Field(min_length=1, max_length=4096)


def history_payload(result: Dict[str, Any]) -> Dict[str, Any]:
    """
    Adds the fields the History page understands to the stored copy of
    the result (the response sent to the page is not changed).
    """

    risk = float(result.get("risk_score") or 0)
    verdict = str(result.get("verdict") or "").upper()

    if "SAFE" == verdict:
        confidence = 100 - risk
    elif "PHISHING" in verdict or verdict == "SUSPICIOUS":
        confidence = risk
    else:
        confidence = None

    return {
        **result,
        "confidence": confidence,
        "fake_probability": risk,
        "real_probability": 100 - risk,
        "provider": result.get("source"),
    }


@router.get("/health")
def health():

    return {
        "status": "ok",
        "virustotal_configured": bool(settings.virustotal_api_key),
    }


@router.post("/analyze")
async def analyze_url(
    payload: URLRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    try:
        result = await analyze_url_input(payload.url)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    # Save to the user's history (synchronous DB work, so run in a thread)
    await asyncio.to_thread(
        save_analysis_record,
        db,
        current_user.id,
        "url",
        history_payload(result),
        str(result.get("url") or payload.url)[:255],
    )

    return result