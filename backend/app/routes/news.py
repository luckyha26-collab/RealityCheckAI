from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.services.news_service import NewsDetector
from app.services.news_extraction_service import NewsExtractionService
from app.services.news_history_service import NewsHistoryService


router = APIRouter()


# ---------------------------------------------
# SERVICES
# ---------------------------------------------

news_detector = NewsDetector()
news_extractor = NewsExtractionService()
news_history = NewsHistoryService()


# ---------------------------------------------
# REQUEST MODELS
# ---------------------------------------------

class NewsAnalyzeRequest(BaseModel):
    text: str

    # Where the text came from, so History can show the real input:
    # "text" (pasted), "url" (article link) or "pdf" (uploaded file)
    source_type: Optional[str] = "text"
    source_url: Optional[str] = None
    source_name: Optional[str] = None


class NewsUrlRequest(BaseModel):
    url: str


# ---------------------------------------------
# HEALTH CHECK
# ---------------------------------------------

@router.get("/health")
def health():

    return {
        "status": "ok",
        "backend": "FastAPI (Gemini AI with local fallback)",
    }


# ---------------------------------------------
# EXTRACT TEXT FROM URL
# ---------------------------------------------

@router.post("/extract-url")
async def extract_url(
    payload: NewsUrlRequest,
    current_user: User = Depends(get_current_user),
):

    url = (payload.url or "").strip()

    if not url or not url.lower().startswith("http"):
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid URL",
        )

    text = news_extractor.extract_from_url(url)

    return {"success": True, "text": text}


# ---------------------------------------------
# EXTRACT TEXT FROM PDF
# ---------------------------------------------

@router.post("/extract-pdf")
async def extract_pdf(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file.",
        )

    try:
        file_bytes = await file.read()

        text = news_extractor.extract_from_pdf(file_bytes)

        return {"success": True, "text": text}

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    except Exception as e:

        print(f"PDF extraction error: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail="Failed to read text from that PDF.",
        )


# ---------------------------------------------
# ANALYZE (saves the result to the database)
#
# Plain `def` (not async): FastAPI runs it in a worker thread,
# which suits the synchronous detector and database session.
# ---------------------------------------------

@router.post("/analyze")
def analyze_news(
    payload: NewsAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    text = (payload.text or "").strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Please enter valid news text.",
        )

    try:
        result = news_detector.analyze(text)

        prediction_data = result["prediction"]

        record = news_history.insert_prediction(
            db=db,
            user_id=current_user.id,
            original_text=text,
            prep_final_text=result["preprocessingSteps"][-1]["result"],
            prediction_data=prediction_data,
            source_type=payload.source_type,
            source_url=payload.source_url,
            source_name=payload.source_name,
        )

        return {
            "id": record["id"],
            "label": record["label"],
            "confidence": record["confidence"],
            "reason": record["reason"],
            "matchedKeywords": record["matchedKeywords"],
            "emotionalScore": record["emotionalScore"],
            "spamScore": record["spamScore"],
            "sourceReliability": record["sourceReliability"],
            "languageAnalysis": record["languageAnalysis"],
            "preprocessingSteps": result["preprocessingSteps"],
            "createdAt": record["createdAt"],
        }

    except HTTPException:
        raise

    except Exception as e:

        print(f"News analysis error: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


# ---------------------------------------------
# HISTORY (current user only)
# ---------------------------------------------

@router.get("/history")
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    return {
        "success": True,
        "history": news_history.get_history(db, current_user.id),
    }


@router.delete("/history/{pred_id}")
def delete_history_item(
    pred_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    deleted = news_history.delete_prediction(
        db, current_user.id, pred_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="History item not found.",
        )

    return {"success": True, "message": "Deleted successfully"}


# ---------------------------------------------
# REPORT (current user only)
# ---------------------------------------------

@router.get("/report")
def get_report(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    return {
        "success": True,
        "report": news_history.get_report(db, current_user.id),
    }