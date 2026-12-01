"""
Password hashing (bcrypt) and JWT token creation/verification.

.env required:
    JWT_SECRET_KEY=<a long random string — generate with:
        python -c "import secrets; print(secrets.token_hex(32))">
    JWT_ALGORITHM=HS256          (optional, this is the default)
    JWT_EXPIRE_MINUTES=1440      (optional, default 24 hours)

Install:
    pip install passlib[bcrypt] python-jose[cryptography]
"""

import os
from datetime import datetime, timedelta, timezone
from typing import Optional

from dotenv import load_dotenv
from jose import JWTError, jwt
from passlib.context import CryptContext


load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not SECRET_KEY:
    raise ValueError(
        "JWT_SECRET_KEY is missing from .env. Generate one with:\n"
        '  python -c "import secrets; print(secrets.token_hex(32))"'
    )

ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:

    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:

    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(
    subject: str,
    expires_minutes: Optional[int] = None,
) -> str:
    """
    subject: typically the user's id (as a string) or email —
    whatever you want available via token["sub"] on decode.
    """

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes or EXPIRE_MINUTES
    )

    payload = {
        "sub": subject,
        "exp": expire,
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Optional[dict]:
    """
    Returns the decoded payload dict, or None if the token is
    invalid/expired.
    """

    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None
