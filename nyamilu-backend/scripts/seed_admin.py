"""
One-time bootstrap script — creates the first admin user.

Why this exists: every write endpoint in the API requires an admin to
already be logged in (see rules.md R-5), but nothing can create a user
account without already being an admin. This script breaks that
chicken-and-egg problem by inserting the first admin directly into the
database, bypassing the API/auth entirely.

Usage (run inside the api container, where DB env vars are already set):

    docker compose exec api python scripts/seed_admin.py \
        --name "Head Teacher" --email admin@nyamilu.school --password "change-this-password"

Safe to run only once per email — it will refuse to create a duplicate.
"""
import argparse
import os
import sys

# Running this file directly (not with `python -m`) only puts this script's
# own folder (scripts/) on the import path, not the project root — so the
# `app` package next to it can't be found without this. Adding the parent
# directory explicitly fixes that.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole, UserStatus


def create_admin(full_name: str, email: str, password: str, phone: str | None = None):
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            print(f"A user with email '{email}' already exists (role={existing.role.value}). "
                  f"Refusing to create a duplicate.")
            sys.exit(1)

        admin = User(
            role=UserRole.admin,
            full_name=full_name,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
            status=UserStatus.active,
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        print(f"Admin user created: id={admin.id}, email={admin.email}")
        print("You can now log in via POST /api/v1/auth/login with this email and password.")
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create the first admin user.")
    parser.add_argument("--name", required=True, help="Full name, e.g. 'Head Teacher'")
    parser.add_argument("--email", required=True, help="Login email for this admin")
    parser.add_argument("--password", required=True, help="Login password (choose something real)")
    parser.add_argument("--phone", required=False, default=None, help="Optional phone number")
    args = parser.parse_args()

    create_admin(full_name=args.name, email=args.email, password=args.password, phone=args.phone)
    
