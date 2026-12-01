"""
One-time script to promote an existing registered user to admin.

There's no admin at all when the database is brand new — every
new registration defaults to is_admin=False. Use this script once
to create your first admin account.

Usage:
    1. Register a normal account first (via your app's signup
       page, or POST /api/auth/register).
    2. From your backend root, run:

           python -m scripts.create_admin your_email@example.com

    3. That user can now log in and access every /api/admin/*
       route, and can promote further admins from the admin
       panel itself.
"""

import sys

from app.database import SessionLocal
from app.models import User


def create_admin(email: str) -> None:

    db = SessionLocal()

    try:

        user = db.query(User).filter(User.email == email).first()

        if not user:
            print(
                f"No user found with email '{email}'. "
                "Register that account first, then re-run this script."
            )
            return

        if user.is_admin:
            print(f"'{email}' is already an admin.")
            return

        user.is_admin = True
        db.commit()

        print(f"'{email}' is now an admin.")

    finally:
        db.close()


if __name__ == "__main__":

    if len(sys.argv) != 2:
        print("Usage: python -m scripts.create_admin <email>")
        sys.exit(1)

    create_admin(sys.argv[1])
