"""
POST /api/v1/auth/login, /refresh, /logout. See PRD.md FR-1..FR-3,
design.md section 4.1.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.auth import LoginRequest, TokenResponse
from app.services.auth_service import authenticate_user, issue_tokens

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = authenticate_user(db, payload.identifier, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": {"code": "INVALID_CREDENTIALS", "message": "Invalid identifier or password."}},
        )
    access_token, refresh_token = issue_tokens(db, user)
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


# TODO: POST /refresh — validate refresh token against refresh_tokens table (hash match,
# not revoked, not expired), issue new access token.
# TODO: POST /logout — revoke the refresh token (set revoked_at).
# TODO: POST /reset-password — token-based reset flow (email link in phase 1).
