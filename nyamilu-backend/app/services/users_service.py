"""
Business logic for users. See design.md section 4.1 (grouped conceptually
with auth) and rules.md R-3 for role definitions.
"""
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User, UserRole
from app.schemas.user import UserCreate


class DuplicateUserError(Exception):
    pass


def create_user(db: Session, data: UserCreate) -> User:
    """
    Admin-only user creation (Teacher, Bursar, or Parent accounts — see
    PRD.md FR-3). At least one of email/phone should be provided so the
    account can actually log in via auth_service.authenticate_user, which
    looks up by either field.
    """
    existing = None
    if data.email:
        existing = db.query(User).filter(User.email == data.email).first()
    if not existing and data.phone:
        existing = db.query(User).filter(User.phone == data.phone).first()
    if existing:
        raise DuplicateUserError("A user with this email or phone already exists.")

    user = User(
        role=data.role,
        full_name=data.full_name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_users(db: Session, role: UserRole | None) -> list[User]:
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.all()