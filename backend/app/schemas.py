"""
Pydantic schemas — request/response shapes for auth and history.
"""

import uuid
from datetime import datetime
from typing import Any, Dict, Optional

from pydantic import BaseModel, EmailStr, Field


# =============================================================
# AUTH
# =============================================================

class UserCreate(BaseModel):

    email: EmailStr

    password: str = Field(min_length=8)

    full_name: Optional[str] = None


class UserOut(BaseModel):

    id: uuid.UUID
    email: EmailStr
    full_name: Optional[str] = None
    is_admin: bool = False
    is_active: bool = True
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):

    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):

    email: EmailStr
    password: str


# =============================================================
# HISTORY
# =============================================================

class AnalysisRecordOut(BaseModel):

    id: uuid.UUID
    module: str
    source_label: Optional[str] = None
    verdict: str
    confidence: Optional[float] = None
    fake_probability: Optional[float] = None
    real_probability: Optional[float] = None
    provider: Optional[str] = None
    raw_result: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class HistoryStats(BaseModel):

    total: int
    fake_count: int
    real_count: int
    suspicious_count: int
    by_module: Dict[str, int]


# =============================================================
# ADMIN
# =============================================================

class UserUpdateAdmin(BaseModel):
    """
    Fields an admin can change about another user. All optional —
    send only what you want to change.
    """

    is_admin: Optional[bool] = None
    is_active: Optional[bool] = None


class AnalysisRecordAdminOut(AnalysisRecordOut):
    """
    Same as AnalysisRecordOut, but includes which user it
    belongs to — only exposed on admin endpoints.
    """

    user_id: uuid.UUID
    user_email: Optional[str] = None


class PlatformStats(BaseModel):

    total_users: int
    total_analyses: int
    active_users: int
    admin_users: int
    by_module: Dict[str, int]
    by_verdict: Dict[str, int]
