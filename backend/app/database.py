"""
Database engine and session setup (PostgreSQL via SQLAlchemy).

.env required:
    DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<dbname>

Install:
    pip install sqlalchemy psycopg2-binary

Setup (one time):
    1. Have a PostgreSQL server running (local install, or a free-tier
       hosted instance — e.g. Neon, Supabase, Railway all offer free
       Postgres if you don't want to install it locally).
    2. Create a database: CREATE DATABASE reality_check;
    3. Set DATABASE_URL in your .env to point at it.
    4. Tables are created automatically on app startup by
       Base.metadata.create_all() — see app/main.py wiring instructions.
"""

import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


load_dotenv()

DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip()

if not DATABASE_URL:
    raise ValueError(
        "DATABASE_URL is missing from .env. Expected format:\n"
        "  postgresql://<user>:<password>@<host>:5432/<dbname>"
    )

# Render and many Postgres hosts provide postgres:// or postgresql:// URLs,
# which default to psycopg2 in SQLAlchemy unless normalized for psycopg v3.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len("postgres://"):]
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len("postgresql://"):]

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    """
    FastAPI dependency — yields a DB session, always closes it
    afterward even if the request raises.

    Usage in a route:
        def my_route(db: Session = Depends(get_db)):
            ...
    """

    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
