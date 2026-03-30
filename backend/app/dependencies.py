"""
app/dependencies.py
-------------------
Shared FastAPI dependency functions.

Location: backend/app/dependencies.py

verify_token:
  - Decodes and validates the JWT signature + expiry
  - Looks up the admin in the database to confirm they still exist
    (handles the case where a token is valid but the admin was deleted)
  - Returns an AdminTokenPayload dataclass so callers get typed access
    to admin_id and email — no more dict["sub"] string parsing in routers

get_current_admin:
  - Convenience dependency that returns the full Admin ORM object
  - Use this when a route needs admin fields beyond id/email
"""

from dataclasses import dataclass

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.admin import Admin

settings = get_settings()
bearer_scheme = HTTPBearer()


@dataclass
class AdminTokenPayload:
    """Typed result from verify_token — avoids dict key access in routers."""
    admin_id: int
    email: str


def verify_token(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AdminTokenPayload:
    """
    1. Decode and validate JWT signature + expiry.
    2. Confirm the admin still exists in the database.
    3. Return a typed AdminTokenPayload.

    Raises HTTP 401 for any failure — expired token, bad signature,
    or admin no longer in DB.
    """
    token = credentials.credentials
    auth_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except JWTError:
        raise auth_error

    raw_id = payload.get("sub")
    email  = payload.get("email", "")
    if raw_id is None:
        raise auth_error

    try:
        admin_id = int(raw_id)
    except (ValueError, TypeError):
        raise auth_error

    # Confirm admin still exists (token could be valid but admin deleted)
    admin = db.scalar(select(Admin).where(Admin.id == admin_id))
    if not admin:
        raise auth_error

    return AdminTokenPayload(admin_id=admin_id, email=email)


def get_current_admin(
    token_payload: AdminTokenPayload = Depends(verify_token),
    db: Session = Depends(get_db),
) -> Admin:
    """
    Returns the full Admin ORM object for routes that need admin fields.
    Depends on verify_token so auth is always checked first.
    """
    admin = db.get(Admin, token_payload.admin_id)
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin account not found.",
        )
    return admin
