import asyncio
import time
import traceback
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.services.job_fraud_service import (
    JobFraudDetector,
    JobFraudAnalysisError,
)
from app.database import get_db
from app.dependencies import get_current_user
from app.history_service import save_analysis_record
from app.models import User


print("=" * 80, flush=True)
print("REALITY CHECK: job_fraud.py LOADED", flush=True)
print(f"FILE LOCATION: {__file__}", flush=True)
print("=" * 80, flush=True)


router = APIRouter()


# =============================================================
# REQUEST SCHEMA
# =============================================================

class JobPostingRequest(BaseModel):

    text: str = Field(
        ...,
        min_length=1,
        description="The full job posting text to analyze.",
    )


# =============================================================
# DETECTOR (lazy-initialized so a missing GROQ_API_KEY doesn't
# prevent the rest of the backend from booting)
# =============================================================

_job_fraud_detector: Optional[JobFraudDetector] = None


def _get_job_fraud_detector() -> JobFraudDetector:
    global _job_fraud_detector
    if _job_fraud_detector is None:
        try:
            _job_fraud_detector = JobFraudDetector()
        except (ValueError, RuntimeError) as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Job fraud detector is not configured: {exc}",
            ) from exc
    return _job_fraud_detector


# =============================================================
# HEALTH
# =============================================================

@router.get("/health")
def health():

    print("[JOB FRAUD] /health CALLED", flush=True)

    return {
        "status": "Backend Working",
        "text_detector": "Groq (openai/gpt-oss-120b)",
    }


# =============================================================
# TEST ENDPOINT
# =============================================================

@router.get("/test")
def test():

    print("[JOB FRAUD] /test CALLED", flush=True)

    return {
        "success": True,
        "message": "Job fraud route is reachable",
    }


# =============================================================
# MAIN ANALYZE ENDPOINT
# =============================================================

@router.post("/analyze")
async def analyze_job_posting(
    payload: JobPostingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    request_id = str(uuid.uuid4())

    start_time = time.time()

    print("", flush=True)
    print("=" * 80, flush=True)
    print("[JOB FRAUD] ANALYZE REQUEST RECEIVED", flush=True)
    print(f"[JOB FRAUD] Request ID: {request_id}", flush=True)
    print(
        f"[JOB FRAUD] Text length: {len(payload.text)} chars",
        flush=True,
    )
    print("=" * 80, flush=True)

    try:

        text = payload.text.strip()

        if not text:
            raise HTTPException(
                status_code=400,
                detail="Paste a job posting first.",
            )

        if len(text) < 30:
            raise HTTPException(
                status_code=400,
                detail=(
                    "That's too short to analyze. Please paste the "
                    "complete job posting."
                ),
            )

        print(
            "[JOB FRAUD] Calling Groq-based job fraud detector...",
            flush=True,
        )

        # JobFraudDetector.analyze() is synchronous (uses the
        # standard, non-async Groq client), so it's run in a
        # thread to avoid blocking the event loop.
        detector = _get_job_fraud_detector()
        result = await asyncio.to_thread(
            detector.analyze,
            text,
        )

        print("[JOB FRAUD] Detector returned", flush=True)
        print(f"[JOB FRAUD] Result: {result}", flush=True)

        if not isinstance(result, dict):
            raise Exception(
                "Job fraud detector returned an invalid result."
            )

        result["detection_type"] = "text"
        result["provider"] = "Groq (job posting analysis)"

        # -------------------------------------------------
        # SAVE TO HISTORY
        #
        # save_analysis_record() is synchronous (plain
        # SQLAlchemy session), so it's run in a thread —
        # same pattern as the detector call above.
        # -------------------------------------------------

        await asyncio.to_thread(
            save_analysis_record,
            db,
            current_user.id,
            "job_fraud",
            {**result, "input_text": text},
            text[:80],  # no natural short "source_label" for pasted text
        )

        print("[JOB FRAUD] <<< ANALYSIS COMPLETE", flush=True)

        return result

    except HTTPException:

        print("[JOB FRAUD] HTTPException occurred", flush=True)

        raise

    except ValueError as e:

        # Raised by JobFraudDetector.analyze() for empty/short
        # input — treat as a client error (400), not a server
        # error.
        print(f"[JOB FRAUD] Validation error: {e}", flush=True)

        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except JobFraudAnalysisError as e:

        print(f"[JOB FRAUD] Analysis error: {e}", flush=True)

        raise HTTPException(
            status_code=502,
            detail=str(e),
        )

    except Exception as e:

        print("", flush=True)
        print("=" * 80, flush=True)
        print("[JOB FRAUD] !!! ANALYSIS ERROR !!!", flush=True)
        print(f"[JOB FRAUD] Request ID: {request_id}", flush=True)
        print(f"[JOB FRAUD] Error Type: {type(e).__name__}", flush=True)
        print(f"[JOB FRAUD] Error: {e}", flush=True)
        print("[JOB FRAUD] Full traceback:", flush=True)

        traceback.print_exc()

        print("=" * 80, flush=True)

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )

    finally:

        processing_time = (time.time() - start_time) * 1000

        print(
            f"[JOB FRAUD] Processing time: {processing_time:.2f} ms",
            flush=True,
        )

'''import asyncio
import time
import traceback
import uuid
from typing import Optional
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.job_fraud_service import (
    JobFraudDetector,
    JobFraudAnalysisError,
)


def _log(message: str) -> None:
    """print() that can never crash on Windows consoles (cp1252)."""
    try:
        print(message, flush=True)
    except UnicodeEncodeError:
        print(message.encode("ascii", "replace").decode("ascii"), flush=True)


_log("[JOB FRAUD] job_fraud.py LOADED")
_log(f"[JOB FRAUD] file: {__file__}")


router = APIRouter()


# =============================================================
# REQUEST SCHEMA
# =============================================================

class JobPostingRequest(BaseModel):

    text: str = Field(
        ...,
        min_length=1,
        description="The full job posting text to analyze.",
    )


# =============================================================
# DETECTOR (created lazily)
#
# Created on first request instead of at import time, so a missing
# GROQ_API_KEY / missing `groq` package can no longer stop the whole
# backend from starting. Instead the endpoint returns a clear JSON
# error message.
# =============================================================

_detector: Optional[JobFraudDetector] = None


def get_detector() -> JobFraudDetector:

    global _detector

    if _detector is None:
        _log("[JOB FRAUD] Initializing detector (Groq)...")
        _detector = JobFraudDetector()
        _log("[JOB FRAUD] Detector initialized.")

    return _detector


# =============================================================
# HEALTH / TEST
# =============================================================

@router.get("/health")
def health():

    return {
        "status": "Backend Working",
        "text_detector": "Groq (openai/gpt-oss-120b)",
    }


@router.get("/test")
def test():

    return {
        "success": True,
        "message": "Job fraud route is reachable",
    }


# =============================================================
# MAIN ANALYZE ENDPOINT
# =============================================================

@router.post("/analyze")
async def analyze_job_posting(payload: JobPostingRequest):

    request_id = str(uuid.uuid4())
    start_time = time.time()

    _log(
        f"[JOB FRAUD] ANALYZE request {request_id} "
        f"({len(payload.text)} chars)"
    )

    try:

        text = payload.text.strip()

        if not text:
            raise HTTPException(
                status_code=400,
                detail="Paste a job posting first.",
            )

        if len(text) < 30:
            raise HTTPException(
                status_code=400,
                detail=(
                    "That's too short to analyze. Please paste the "
                    "complete job posting."
                ),
            )

        # ---- create detector (config problems -> clear JSON error)
        try:
            detector = get_detector()
        except (ValueError, RuntimeError) as e:
            _log(f"[JOB FRAUD] Detector config error: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Job fraud detector is not configured: {e}",
            )

        # analyze() is synchronous (standard Groq client) -> run it in
        # a worker thread so the event loop isn't blocked.
        result = await asyncio.to_thread(detector.analyze, text)

        if not isinstance(result, dict):
            raise Exception(
                "Job fraud detector returned an invalid result."
            )

        result["detection_type"] = "text"
        result["provider"] = "Groq (job posting analysis)"

        _log(f"[JOB FRAUD] Analysis complete: {result.get('label')}")

        return result

    except HTTPException:
        raise

    except ValueError as e:
        # Raised by JobFraudDetector.analyze() for empty/short input.
        _log(f"[JOB FRAUD] Validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))

    except JobFraudAnalysisError as e:
        _log(f"[JOB FRAUD] Analysis error: {e}")
        raise HTTPException(status_code=502, detail=str(e))

    except Exception as e:
        _log(
            f"[JOB FRAUD] !!! ANALYSIS ERROR (request {request_id}) "
            f"{type(e).__name__}: {e}"
        )
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"{type(e).__name__}: {e}",
        )

    finally:
        _log(
            f"[JOB FRAUD] Processing time: "
            f"{(time.time() - start_time) * 1000:.0f} ms"
        )
'''