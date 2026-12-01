"""
Admin API: manage users and every user's analysis history.

All routes require an admin account (require_admin -> 403 otherwise).

Register it in main.py with:

    from app.routes import admin as admin_routes
    app.include_router(admin_routes.router, prefix="/api/admin", tags=["Admin"])
"""

import uuid
from datetime import timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.media_storage import delete_media
from app.models import AnalysisRecord, User


router = APIRouter()


# =============================================================
# HELPERS
# =============================================================

def _iso(dt) -> Optional[str]:

    if dt is None:
        return None

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)

    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _parse_uuid(value: str, what: str) -> uuid.UUID:

    try:
        return uuid.UUID(value)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"{what} not found.")


def _get_user(db: Session, user_id: str) -> User:

    user = (
        db.query(User)
        .filter(User.id == _parse_uuid(user_id, "User"))
        .first()
    )

    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")

    return user


def _get_analysis(db: Session, record_id: str) -> AnalysisRecord:

    row = (
        db.query(AnalysisRecord)
        .filter(AnalysisRecord.id == _parse_uuid(record_id, "Analysis"))
        .first()
    )

    if row is None:
        raise HTTPException(status_code=404, detail="Analysis not found.")

    return row


# The verdict the app really shows: the detector's own field first,
# then the stored column (same rule the History page uses).
_VERDICT_EXPR = func.lower(
    func.coalesce(
        AnalysisRecord.raw_result["verdict"].astext,
        AnalysisRecord.raw_result["prediction"].astext,
        AnalysisRecord.raw_result["label"].astext,
        AnalysisRecord.verdict,
    )
)


def _display_verdict(row: AnalysisRecord) -> str:

    raw = row.raw_result or {}

    value = (
        raw.get("verdict")
        or raw.get("prediction")
        or raw.get("label")
        or row.verdict
        or "unknown"
    )

    return str(value).lower()


# =============================================================
# USERS
# =============================================================

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None


def _serialize_user(user: User, analysis_count: int = 0) -> Dict[str, Any]:

    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "is_admin": bool(user.is_admin),
        "is_active": bool(user.is_active),
        "created_at": _iso(user.created_at),
        "analysis_count": analysis_count,
    }


@router.get("/users")
def list_users(
    search: Optional[str] = Query(None, description="Email or name"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    base = db.query(User)

    if search and search.strip():
        pattern = f"%{search.strip()}%"

        base = base.filter(
            or_(User.email.ilike(pattern), User.full_name.ilike(pattern))
        )

    total = base.count()

    users: List[User] = (
        base.order_by(User.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    # Number of analyses per user (one query for the whole page)
    counts: Dict[Any, int] = {}

    if users:
        rows = (
            db.query(AnalysisRecord.user_id, func.count(AnalysisRecord.id))
            .filter(AnalysisRecord.user_id.in_([u.id for u in users]))
            .group_by(AnalysisRecord.user_id)
            .all()
        )

        counts = {user_id: count for user_id, count in rows}

    return {
        "success": True,
        "total": total,
        "users": [_serialize_user(u, counts.get(u.id, 0)) for u in users],
    }


@router.patch("/users/{user_id}")
def update_user(
    user_id: str,
    payload: UserUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    user = _get_user(db, user_id)

    # An admin must not lock themselves out
    if user.id == admin.id:
        if payload.is_active is False:
            raise HTTPException(
                status_code=400,
                detail="You cannot deactivate your own account.",
            )

        if payload.is_admin is False:
            raise HTTPException(
                status_code=400,
                detail="You cannot remove your own admin access.",
            )

    if payload.email is not None:
        email = payload.email.strip()

        if "@" not in email or " " in email or len(email) > 254:
            raise HTTPException(
                status_code=400,
                detail="Please enter a valid email address.",
            )

        taken = (
            db.query(User)
            .filter(User.email == email, User.id != user.id)
            .first()
        )

        if taken:
            raise HTTPException(
                status_code=400,
                detail="Another account already uses this email.",
            )

        user.email = email

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()[:100] or None

    if payload.is_active is not None:
        user.is_active = payload.is_active

    if payload.is_admin is not None:
        user.is_admin = payload.is_admin

    db.commit()
    db.refresh(user)

    count = (
        db.query(func.count(AnalysisRecord.id))
        .filter(AnalysisRecord.user_id == user.id)
        .scalar()
    )

    return {"success": True, "user": _serialize_user(user, count or 0)}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    user = _get_user(db, user_id)

    if user.id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot delete your own account.",
        )

    # Remember the stored files so they can be removed after the commit
    media_paths = [
        (record.raw_result or {}).get("media_path")
        for record in db.query(AnalysisRecord)
        .filter(AnalysisRecord.user_id == user.id)
        .all()
    ]

    db.delete(user)  # analyses are deleted with the user (cascade)
    db.commit()

    for path in media_paths:
        delete_media(path)

    return {"success": True, "message": "User deleted successfully"}


# =============================================================
# ANALYSES (every user's history)
# =============================================================

class AnalysisUpdate(BaseModel):
    source_label: Optional[str] = None
    verdict: Optional[str] = None


def _serialize_analysis(
    row: AnalysisRecord,
    user_email: Optional[str],
    user_name: Optional[str],
    include_raw: bool = False,
) -> Dict[str, Any]:

    raw = dict(row.raw_result or {})

    # Never expose the server-side file path
    has_media = bool(raw.pop("media_path", None))

    data: Dict[str, Any] = {
        "id": str(row.id),
        "user_id": str(row.user_id),
        "user_email": user_email,
        "user_name": user_name,
        "module": row.module,
        "source_label": row.source_label,
        "verdict": _display_verdict(row),
        "confidence": row.confidence,
        "provider": row.provider,
        "has_media": has_media,
        "created_at": _iso(row.created_at),
    }

    if include_raw:
        data["raw_result"] = raw

    return data


@router.get("/analyses")
def list_analyses(
    search: Optional[str] = Query(None, description="Title or user email"),
    module: Optional[str] = Query(None),
    verdict: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    query = db.query(
        AnalysisRecord, User.email, User.full_name
    ).join(User, User.id == AnalysisRecord.user_id)

    if search and search.strip():
        pattern = f"%{search.strip()}%"

        query = query.filter(
            or_(
                AnalysisRecord.source_label.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    if module:
        query = query.filter(AnalysisRecord.module == module)

    if verdict:
        query = query.filter(_VERDICT_EXPR == verdict.strip().lower())

    if user_id:
        query = query.filter(
            AnalysisRecord.user_id == _parse_uuid(user_id, "User")
        )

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
        "analyses": [
            _serialize_analysis(record, email, name)
            for record, email, name in rows
        ],
    }


@router.get("/analyses/{record_id}")
def get_analysis(
    record_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    row = _get_analysis(db, record_id)

    owner = db.query(User).filter(User.id == row.user_id).first()

    return {
        "success": True,
        "analysis": _serialize_analysis(
            row,
            owner.email if owner else None,
            owner.full_name if owner else None,
            include_raw=True,
        ),
    }


def _match_case(old: Any, new: str) -> str:
    """Keep the existing style: FAKE stays upper-case, fake stays lower."""

    if isinstance(old, str) and old.isupper():
        return new.upper()

    return new.lower()


@router.patch("/analyses/{record_id}")
def update_analysis(
    record_id: str,
    payload: AnalysisUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    row = _get_analysis(db, record_id)

    if payload.source_label is not None:
        row.source_label = payload.source_label.strip()[:255] or None

    if payload.verdict is not None:
        verdict = payload.verdict.strip().lower()

        if not verdict or len(verdict) > 40:
            raise HTTPException(
                status_code=400,
                detail="Please provide a valid verdict.",
            )

        row.verdict = verdict

        # The app shows the detector's own field first, so keep the
        # stored result in step with the corrected verdict.
        raw = dict(row.raw_result or {})

        for key in ("verdict", "prediction", "label"):
            if key in raw:
                raw[key] = _match_case(raw[key], verdict)

        raw.setdefault("verdict", verdict)
        raw["edited_by_admin"] = True

        # Assign a new dict so SQLAlchemy detects the JSONB change
        row.raw_result = raw

    db.commit()
    db.refresh(row)

    owner = db.query(User).filter(User.id == row.user_id).first()

    return {
        "success": True,
        "analysis": _serialize_analysis(
            row,
            owner.email if owner else None,
            owner.full_name if owner else None,
        ),
    }


@router.delete("/analyses/{record_id}")
def delete_analysis(
    record_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):

    row = _get_analysis(db, record_id)

    media_path = (row.raw_result or {}).get("media_path")

    db.delete(row)
    db.commit()

    delete_media(media_path)

    return {"success": True, "message": "Analysis deleted successfully"}