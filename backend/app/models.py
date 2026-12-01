"""
Database models: User and AnalysisRecord.

AnalysisRecord is intentionally generic (a "module" string field)
so it covers every detection type in this project (image, video,
audio, job_fraud, and any future module like fake-news or email
phishing) without needing a separate table per module.
"""

import uuid

from sqlalchemy import (
    Column,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class User(Base):

    __tablename__ = "users"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    email = Column(
        String,
        unique=True,
        nullable=False,
        index=True,
    )

    hashed_password = Column(String, nullable=False)

    full_name = Column(String, nullable=True)

    is_admin = Column(Boolean, nullable=False, default=False)

    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    analyses = relationship(
        "AnalysisRecord",
        back_populates="user",
        cascade="all, delete-orphan",
    )


class AnalysisRecord(Base):

    __tablename__ = "analysis_records"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # e.g. "image", "video", "audio", "job_fraud", "fake_news", ...
    module = Column(String, nullable=False, index=True)

    # Original filename, or a short label for text-based modules
    # (e.g. the job posting's title, if you want to extract one).
    source_label = Column(String, nullable=True)

    # "real" / "fake" / "fraudulent" / "legitimate" / "suspicious" —
    # whatever verdict.lower() the module produced.
    verdict = Column(String, nullable=False, index=True)

    confidence = Column(Float, nullable=True)

    fake_probability = Column(Float, nullable=True)

    real_probability = Column(Float, nullable=True)

    provider = Column(String, nullable=True)

    # The full result dict from the detector, stored as JSONB so it
    # can be queried/filtered later if needed, and so nothing about
    # the original result is lost even though the columns above only
    # surface the common fields.
    raw_result = Column(JSONB, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        index=True,
    )

    user = relationship("User", back_populates="analyses")
