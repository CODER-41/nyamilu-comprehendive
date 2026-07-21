"""
Business logic for login/refresh — kept out of the router per design.md
section 1 ("routers stay thin").
"""
import hashlib
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import verify_password, create_access_token, create_refresh_token, decode_token
from app.models.user import User
from app.models.user import RefreshToken


def authenticate_user(db: Session, identifier: str, password: str) -> User | None:
    user = db.query(User).filter(
        or_(User.email == identifier, User.phone == identifier)
    ).first()
    if not user or not verify_password(password, user.password_hash):
        return None
    return user


def issue_tokens(db: Session, user: User) -> tuple[str, str]:
    access_token = create_access_token(subject=str(user.id), role=user.role.value)
    refresh_token = create_refresh_token(subject=str(user.id))

    token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
    db_token = RefreshToken(
        id=uuid.uuid4(),
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days),
        created_at=datetime.now(timezone.utc),
    )
    db.add(db_token)
    db.commit()
    return access_token, refresh_token
