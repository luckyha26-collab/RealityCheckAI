"""
Shared helper for saving a detector's result dict to the database.

Every detector in this project (Hive, Modulate, the job fraud
detector, etc.) already returns a dict with the same common keys:
prediction/verdict, confidence, fake_probability, real_probability,
provider. This pulls those out into their own columns for easy
querying/filtering, and stores the entire dict as-is in raw_result
so nothing is lost.

This is a plain synchronous function (uses a normal SQLAlchemy
Session) — call it via asyncio.to_thread from async route handlers,
matching the pattern already used elsewhere in this project for
synchronous work (Hive, Modulate, etc.).
"""

import uuid
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models import AnalysisRecord


def save_analysis_record(
    db: Session,
    user_id: uuid.UUID,
    module: str,
    result: Dict[str, Any],
    source_label: Optional[str] = None,
) -> AnalysisRecord:

    verdict = str(
        result.get("verdict")
        or result.get("prediction")
        or "unknown"
    ).lower()

    record = AnalysisRecord(
        user_id=user_id,
        module=module,
        source_label=source_label,
        verdict=verdict,
        confidence=result.get("confidence"),
        fake_probability=result.get("fake_probability"),
        real_probability=result.get("real_probability"),
        provider=result.get("provider"),
        raw_result=result,
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record
