"""
Business logic for login/refresh — kept out of the router per design.md
section 1 ("routers stay thin").
"""
import hashlib
import uuid
from datetime import datetime, timedelta, timezone

from jose import JWTError
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import verify_password, create_access_token, create_refresh_token, decode_token
from app.models.user import User, UserStatus
from app.models.user import RefreshToken


def authenticate_user(db: Session, identifier: str, password: str) -> User | None:
    user = db.query(User).filter(
        or_(User.email == identifier, User.phone == identifier)
    ).first()
    if (
        not user
        or user.status != UserStatus.active
        or not verify_password(password, user.password_hash)
    ):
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
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=settings.refresh_token_expire_minutes),
        created_at=datetime.now(timezone.utc),
    )
    db.add(db_token)
    db.commit()
    return access_token, refresh_token


class InvalidRefreshTokenError(Exception):
    pass


def refresh_access_token(db: Session, refresh_token: str) -> tuple[str, str]:
    """
    Validates the refresh token's signature/expiry AND its DB record (hash
    match, not revoked, not expired). Rotates on every use: the old DB row
    is revoked and a brand new access+refresh pair is issued.
    """
    try:
        payload = decode_token(refresh_token)
    except JWTError:
        raise InvalidRefreshTokenError("Malformed or expired refresh token.")

    if payload.get("type") != "refresh":
        raise InvalidRefreshTokenError("Wrong token type.")

    user_id = payload.get("sub")
    if not user_id:
        raise InvalidRefreshTokenError("Missing subject claim.")

    token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
    db_token = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_hash, RefreshToken.user_id == uuid.UUID(user_id))
        .first()
    )
    if not db_token:
        raise InvalidRefreshTokenError("Refresh token not recognized.")
    if db_token.revoked_at is not None:
        raise InvalidRefreshTokenError("Refresh token has been revoked.")
    if db_token.expires_at < datetime.now(timezone.utc):
        raise InvalidRefreshTokenError("Refresh token has expired.")

    user = db.get(User, uuid.UUID(user_id))
    if not user or user.status != UserStatus.active:
        raise InvalidRefreshTokenError("User is no longer active.")

    db_token.revoked_at = datetime.now(timezone.utc)
    db.commit()

    return issue_tokens(db, user)


def revoke_refresh_token(db: Session, refresh_token: str) -> None:
    """Used by /logout. Silently no-ops on an already-invalid token."""
    try:
        payload = decode_token(refresh_token)
    except JWTError:
        return

    user_id = payload.get("sub")
    if not user_id:
        return

    token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
    db_token = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_hash, RefreshToken.user_id == uuid.UUID(user_id))
        .first()
    )
    if db_token and db_token.revoked_at is None:
        db_token.revoked_at = datetime.now(timezone.utc)
        db.commit()
