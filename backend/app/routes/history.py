"""
History API: returns the logged-in user's saved analyses from the
analysis_records table (all modules in one list).

Register it in main.py with:

    from app.routes import history as history_routes
    app.include_router(history_routes.router, prefix="/api/history", tags=["History"])
"""

import uuid
from datetime import timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.media_storage import delete_media, resolve_media_path
from app.models import AnalysisRecord, User


router = APIRouter()


# ---------------------------------------------
# HELPERS
# ---------------------------------------------

def _iso(dt) -> Optional[str]:

    if dt is None:
        return None

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)

    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _serialize(row: AnalysisRecord) -> dict:

    raw = dict(row.raw_result or {})

    # Never expose the server-side file path, only whether a file exists
    has_media = bool(raw.pop("media_path", None))

    return {
        "id": str(row.id),
        "module": row.module,
        "source_label": row.source_label,
        "verdict": row.verdict,
        "confidence": row.confidence,
        "fake_probability": row.fake_probability,
        "real_probability": row.real_probability,
        "provider": row.provider,
        "has_media": has_media,
        "raw_result": raw,
        "created_at": _iso(row.created_at),
    }


def _parse_id(record_id: str) -> uuid.UUID:

    try:
        return uuid.UUID(record_id)
    except ValueError:
        raise HTTPException(
            status_code=404,
            detail="History record not found.",
        )


def _get_own_record(
    db: Session, user_id, record_id: str
) -> AnalysisRecord:

    row = (
        db.query(AnalysisRecord)
        .filter(
            AnalysisRecord.id == _parse_id(record_id),
            AnalysisRecord.user_id == user_id,
        )
        .first()
    )

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="History record not found.",
        )

    return row


# ---------------------------------------------
# LIST (newest first, current user only)
# ---------------------------------------------

@router.get("")
def list_history(
    module: Optional[str] = Query(
        None, description="Filter by module, e.g. job_fraud, image"
    ),
    limit: int = Query(200, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    query = db.query(AnalysisRecord).filter(
        AnalysisRecord.user_id == current_user.id
    )

    if module:
        query = query.filter(AnalysisRecord.module == module)

    total = query.count()

    rows = (
        query.order_by(AnalysisRecord.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return {
        "success": True,
        "total": total,
        "history": [_serialize(row) for row in rows],
    }


# ---------------------------------------------
# ONE RECORD
# ---------------------------------------------

@router.get("/{record_id}")
def get_history_item(
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    row = _get_own_record(db, current_user.id, record_id)

    return {"success": True, "record": _serialize(row)}


# ---------------------------------------------
# STORED FILE (image / video / audio of a deepfake analysis)
# ---------------------------------------------

@router.get("/{record_id}/file")
def get_history_file(
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    row = _get_own_record(db, current_user.id, record_id)

    raw = row.raw_result or {}

    relative_path = raw.get("media_path")

    path = resolve_media_path(relative_path) if relative_path else None

    if not path:
        raise HTTPException(
            status_code=404,
            detail="No stored file for this record.",
        )

    return FileResponse(
        path,
        media_type=raw.get("media_content_type")
        or "application/octet-stream",
    )


# ---------------------------------------------
# DELETE ONE RECORD
# ---------------------------------------------

@router.delete("/{record_id}")
def delete_history_item(
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    row = _get_own_record(db, current_user.id, record_id)

    media_path = (row.raw_result or {}).get("media_path")

    db.delete(row)
    db.commit()

    # Remove the stored image/video/audio file too
    delete_media(media_path)

    return {"success": True, "message": "Deleted successfully"}