import uuid
from datetime import timezone

from sqlalchemy.orm import Session

from app.models import AnalysisRecord


# Value stored in analysis_records.module for every news analysis.
MODULE_NAME = "fake_news"


def _iso(dt) -> str:
    """Format a datetime like the old JSON file did (UTC, ending in Z)."""

    if dt is None:
        return ""

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)

    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


class NewsHistoryService:
    """
    PostgreSQL persistence for news predictions.

    Every record is stored in the shared `analysis_records` table
    (module = "fake_news") and is tied to the logged-in user, so each
    user only sees and deletes their own history.

    The dictionaries returned here have exactly the same shape as the
    old JSON-file version, so the frontend needs no changes.
    """

    # ---------------------------------------------
    # ROW -> DICT (shape the frontend expects)
    # ---------------------------------------------

    def _to_dict(self, row: AnalysisRecord) -> dict:

        raw = row.raw_result or {}

        return {
            "id": str(row.id),
            "originalText": raw.get("originalText", ""),
            "preprocessedText": raw.get("preprocessedText", ""),
            "label": raw.get("label", (row.verdict or "").upper()),
            "confidence": (
                row.confidence
                if row.confidence is not None
                else raw.get("confidence", 0)
            ),
            "reason": raw.get("reason", ""),
            "matchedKeywords": raw.get("matchedKeywords", []),
            "emotionalScore": raw.get("emotionalScore", 0),
            "spamScore": raw.get("spamScore", 0),
            "sourceReliability": raw.get("sourceReliability"),
            "languageAnalysis": raw.get("languageAnalysis"),
            "createdAt": _iso(row.created_at),
        }

    # ---------------------------------------------
    # INSERT A NEW PREDICTION RECORD
    # ---------------------------------------------

    def insert_prediction(
        self,
        db: Session,
        user_id,
        original_text: str,
        prep_final_text: str,
        prediction_data: dict,
        source_type: str = "text",
        source_url: str | None = None,
        source_name: str | None = None,
    ) -> dict:

        label = str(prediction_data["label"])

        source_type = (source_type or "text").lower().strip()
        if source_type not in {"text", "url", "pdf"}:
            source_type = "text"

        source_url = (source_url or "").strip()[:2000] or None
        source_name = (source_name or "").strip()[:255] or None

        # Short title shown in History: the link, the PDF name, or the text start
        if source_type == "url" and source_url:
            source_label = source_url[:255]
        elif source_type == "pdf" and source_name:
            source_label = source_name
        else:
            source_type = "text"
            source_label = original_text[:80]

        raw_result = {
            "originalText": original_text,
            "preprocessedText": prep_final_text,
            "label": label,
            "confidence": prediction_data["confidence"],
            "reason": prediction_data["reason"],
            "matchedKeywords": prediction_data["matchedKeywords"],
            "emotionalScore": prediction_data["emotionalScore"],
            "spamScore": prediction_data["spamScore"],
            "sourceReliability": prediction_data["sourceReliability"],
            "languageAnalysis": prediction_data["languageAnalysis"],
            "sourceType": source_type,
            "sourceUrl": source_url if source_type == "url" else None,
            "sourceName": source_name if source_type == "pdf" else None,
        }

        row = AnalysisRecord(
            user_id=user_id,
            module=MODULE_NAME,
            source_label=source_label,
            verdict=label.lower(),
            confidence=prediction_data["confidence"],
            raw_result=raw_result,
        )

        db.add(row)
        db.commit()
        db.refresh(row)

        return self._to_dict(row)

    # ---------------------------------------------
    # HISTORY (only the current user's news records)
    # ---------------------------------------------

    def get_history(self, db: Session, user_id) -> list:

        rows = (
            db.query(AnalysisRecord)
            .filter(
                AnalysisRecord.user_id == user_id,
                AnalysisRecord.module == MODULE_NAME,
            )
            .order_by(AnalysisRecord.created_at.desc())
            .all()
        )

        return [self._to_dict(row) for row in rows]

    def delete_prediction(self, db: Session, user_id, pred_id: str) -> bool:
        """Returns True if a record was deleted, False if not found."""

        try:
            record_id = uuid.UUID(pred_id)
        except ValueError:
            return False

        row = (
            db.query(AnalysisRecord)
            .filter(
                AnalysisRecord.id == record_id,
                AnalysisRecord.user_id == user_id,
                AnalysisRecord.module == MODULE_NAME,
            )
            .first()
        )

        if row is None:
            return False

        db.delete(row)
        db.commit()

        return True

    # ---------------------------------------------
    # REPORT (statistics for the current user)
    # ---------------------------------------------

    def get_report(self, db: Session, user_id) -> dict:

        preds = self.get_history(db, user_id)

        total = len(preds)

        fakes = sum(1 for p in preds if p.get("label") == "FAKE")
        reals = total - fakes

        avg_conf = (
            round(sum(p.get("confidence", 0) for p in preds) / total)
            if total > 0
            else 0
        )
        avg_emo = (
            round(sum(p.get("emotionalScore", 0) for p in preds) / total)
            if total > 0
            else 0
        )
        avg_spam = (
            round(sum(p.get("spamScore", 0) for p in preds) / total)
            if total > 0
            else 0
        )

        return {
            "totalChecked": total,
            "fakeCount": fakes,
            "realCount": reals,
            "averageConfidence": avg_conf,
            "averageEmotionalScore": avg_emo,
            "averageSpamScore": avg_spam,
            "recentSearches": preds[:5],
            "categoryDistribution": [
                {"name": "Fake News Articles", "value": fakes},
                {"name": "Real Verified News", "value": reals},
            ],
        }