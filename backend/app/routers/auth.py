from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import verify_token, AdminTokenPayload
from app.schemas.admin import LoginRequest, TokenResponse, AdminOut
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    admin = auth_service.authenticate_admin(db, payload.email, payload.password)
    token = auth_service.create_access_token(admin.id, admin.email)
    return TokenResponse(access_token=token)


@router.get("/me", response_model=AdminOut)
def me(token: AdminTokenPayload = Depends(verify_token), db: Session = Depends(get_db)):
    admin = auth_service.get_admin_by_id(db, token.admin_id)
    return admin
