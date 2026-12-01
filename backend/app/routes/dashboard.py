"""
Dashboard API: real numbers for the logged-in user, calculated from the
analysis_records table.

Register it in main.py with:

    from app.routes import dashboard as dashboard_routes
    app.include_router(dashboard_routes.router, prefix="/api/dashboard", tags=["Dashboard"])
"""

from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Iterable, List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import AnalysisRecord, User


router = APIRouter()


# =============================================================
# VERDICT / MODULE NAMES (same rules as the History page)
# =============================================================

THREAT_WORDS = {
    "fake", "fraudulent", "fraud", "scam", "deepfake", "ai",
    "ai-generated", "ai_generated", "synthetic", "manipulated",
    "phishing", "malicious",
}

SAFE_WORDS = {
    "real", "legitimate", "authentic", "human", "genuine",
    "safe", "benign",
}

SUSPICIOUS_WORDS = {
    "suspicious", "uncertain", "medium", "risky", "unverified",
}

CATEGORY_ORDER = [
    "News Detection",
    "URL Detection",
    "Email Detection",
    "Fake Jobs",
    "Deepfake Detection",
]


def category_of(module: str) -> str:

    m = (module or "").lower()

    if "news" in m:
        return "News Detection"
    if "url" in m:
        return "URL Detection"
    if "email" in m:
        return "Email Detection"
    if "job" in m:
        return "Fake Jobs"

    return "Deepfake Detection"  # image / video / audio


def status_of(verdict: Optional[str]) -> str:

    v = (verdict or "").lower().strip()

    if "phishing" in v or "malicious" in v or v in THREAT_WORDS:
        return "threat"

    if v in SAFE_WORDS:
        return "safe"

    if v in SUSPICIOUS_WORDS:
        return "suspicious"

    return "unknown"


STATUS_LABELS = {
    "threat": "Fake",
    "safe": "Real",
    "suspicious": "Suspicious",
    "unknown": "Unknown",
}


def _percent(value: Optional[float]) -> Optional[float]:

    if value is None:
        return None

    number = float(value)

    # Some modules store 0-1, others 0-100
    if 0 < number <= 1:
        number *= 100

    return max(0.0, min(100.0, number))


def _iso(dt: Optional[datetime]) -> Optional[str]:

    if dt is None:
        return None

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)

    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


# =============================================================
# SUMMARY (pure function, easy to test)
# =============================================================

def build_summary(
    rows: Iterable[Dict[str, Any]],
    tz_offset_minutes: int = 0,
    now: Optional[datetime] = None,
    days: int = 7,
    recent_limit: int = 5,
) -> Dict[str, Any]:
    """
    rows: dicts with id, module, source_label, verdict, confidence,
          created_at (newest first is not required).
    tz_offset_minutes: the viewer's offset from UTC (India = 330), so
          "today" and the daily chart use the viewer's own days.
    """

    now = now or datetime.now(timezone.utc)
    offset = timedelta(minutes=tz_offset_minutes)

    def local_day(dt: datetime):

        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)

        return (dt + offset).date()

    today = (now + offset).date()

    day_list = [today - timedelta(days=i) for i in range(days - 1, -1, -1)]
    daily = {d: {"total": 0, "threats": 0} for d in day_list}

    status_counts: Counter = Counter()
    category_counts: Counter = Counter()
    category_threats: Counter = Counter()

    confidences: List[float] = []
    today_count = 0

    ordered = sorted(
        rows,
        key=lambda r: r["created_at"]
        or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )

    recent: List[Dict[str, Any]] = []

    for row in ordered:

        status = status_of(row["verdict"])
        category = category_of(row["module"])

        status_counts[status] += 1
        category_counts[category] += 1

        if status == "threat":
            category_threats[category] += 1

        confidence = _percent(row.get("confidence"))

        if confidence is not None:
            confidences.append(confidence)

        created = row["created_at"]

        if created is not None:
            day = local_day(created)

            if day == today:
                today_count += 1

            if day in daily:
                daily[day]["total"] += 1

                if status == "threat":
                    daily[day]["threats"] += 1

        if len(recent) < recent_limit:
            recent.append(
                {
                    "id": str(row["id"]),
                    "module": row["module"],
                    "category": category,
                    "title": (row.get("source_label") or "").strip()
                    or f"{category} analysis",
                    "status": STATUS_LABELS[status],
                    "confidence": confidence,
                    "created_at": _iso(created),
                }
            )

    total = sum(status_counts.values())
    threats = status_counts["threat"]

    return {
        "success": True,
        "totals": {
            "total": total,
            "threats": threats,
            "suspicious": status_counts["suspicious"],
            "safe": status_counts["safe"],
            "unknown": status_counts["unknown"],
            "today": today_count,
            "last_7_days": sum(d["total"] for d in daily.values()),
            "threat_rate": round(threats / total * 100, 1) if total else 0,
            "average_confidence": (
                round(sum(confidences) / len(confidences), 1)
                if confidences
                else None
            ),
        },
        "by_category": [
            {
                "category": name,
                "count": category_counts[name],
                "threats": category_threats[name],
            }
            for name in CATEGORY_ORDER
        ],
        "daily": [
            {
                "date": d.isoformat(),
                "label": d.strftime("%a"),
                "total": daily[d]["total"],
                "threats": daily[d]["threats"],
            }
            for d in day_list
        ],
        "recent": recent,
    }


# =============================================================
# ROUTE
# =============================================================

# The verdict the app really shows: the detector's own field first,
# then the stored column (same rule as the History and Admin pages).
_VERDICT_EXPR = func.lower(
    func.coalesce(
        AnalysisRecord.raw_result["verdict"].astext,
        AnalysisRecord.raw_result["prediction"].astext,
        AnalysisRecord.raw_result["label"].astext,
        AnalysisRecord.verdict,
    )
)


@router.get("/summary")
def dashboard_summary(
    tz_offset_minutes: int = Query(
        0,
        ge=-840,
        le=840,
        description="Viewer's offset from UTC in minutes (India = 330)",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    records = (
        db.query(
            AnalysisRecord.id,
            AnalysisRecord.module,
            AnalysisRecord.source_label,
            AnalysisRecord.confidence,
            AnalysisRecord.created_at,
            _VERDICT_EXPR.label("verdict"),
        )
        .filter(AnalysisRecord.user_id == current_user.id)
        .all()
    )

    rows = [
        {
            "id": r.id,
            "module": r.module,
            "source_label": r.source_label,
            "confidence": r.confidence,
            "created_at": r.created_at,
            "verdict": r.verdict,
        }
        for r in records
    ]

    return build_summary(rows, tz_offset_minutes)