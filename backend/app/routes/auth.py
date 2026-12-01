import os
import secrets

import requests
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

try:
    # Makes sure GOOGLE_CLIENT_ID from backend/.env is available
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from app.auth_service import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import UserCreate, UserOut, Token, LoginRequest


router = APIRouter()


class GoogleLoginRequest(BaseModel):
    access_token: str


@router.post(
    "/register",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: UserCreate, db: Session = Depends(get_db)):

    existing = (
        db.query(User)
        .filter(User.email == payload.email)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@router.post("/login", response_model=Token)
def login(payload: LoginRequest, db: Session = Depends(get_db)):

    user = (
        db.query(User)
        .filter(User.email == payload.email)
        .first()
    )

    if not user or not verify_password(
        payload.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    # Blocked accounts (set by an admin) cannot log in
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )

    access_token = create_access_token(subject=str(user.id))

    return Token(access_token=access_token)


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):

    return current_user


@router.post("/google", response_model=Token)
def google_login(
    payload: GoogleLoginRequest,
    db: Session = Depends(get_db),
):
    """Sign in (or sign up) with a Google access token from the browser."""

    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()

    if not client_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google sign-in is not configured on the server.",
        )

    # 1) Ask Google who this token belongs to and which app it was issued for
    try:
        info_response = requests.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"access_token": payload.access_token},
            timeout=10,
        )
    except requests.RequestException:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not reach Google. Please try again.",
        )

    if info_response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google sign-in.",
        )

    info = info_response.json()

    # 2) The token must have been issued to THIS application
    if client_id not in (info.get("aud"), info.get("azp")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This Google sign-in was not issued for this app.",
        )

    email = (info.get("email") or "").strip()

    if not email or str(info.get("email_verified")).lower() != "true":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your Google email address is not verified.",
        )

    # 3) Optional: the display name
    full_name = None

    try:
        profile = requests.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {payload.access_token}"},
            timeout=10,
        )

        if profile.status_code == 200:
            full_name = profile.json().get("name")
    except requests.RequestException:
        pass

    # 4) Find the account, or create it on first Google sign-in
    user = (
        db.query(User)
        .filter(func.lower(User.email) == email.lower())
        .first()
    )

    if user is None:
        user = User(
            email=email,
            # Google users never type a password here; store an
            # unguessable one so the column is never empty.
            hashed_password=hash_password(secrets.token_urlsafe(32)),
            full_name=full_name,
        )

        db.add(user)
        db.commit()
        db.refresh(user)

    elif not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )

    return Token(access_token=create_access_token(subject=str(user.id)))