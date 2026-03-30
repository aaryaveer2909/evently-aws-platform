"""
app/schemas/admin.py
--------------------
Pydantic schemas for auth and admin-specific responses.

Location: backend/app/schemas/admin.py
"""

from datetime import datetime
from pydantic import BaseModel, EmailStr

from app.models.event import EventStatus
from app.schemas.category import CategoryOut


# ── Auth schemas ──────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class AdminOut(BaseModel):
    id: int
    email: str

    model_config = {"from_attributes": True}


# ── Admin event review schemas ────────────────────────────────────────────────

class AdminEventOut(BaseModel):
    """
    Full admin-facing event shape for the review queue.
    Includes all workflow fields and reviewer identity.
    Returned by GET /api/admin/events and GET /api/admin/events/pending.
    """
    id: int
    title: str
    description: str
    event_date: datetime
    location: str
    organizer_name: str
    organizer_email: str
    image_url: str | None

    status: EventStatus
    rejection_reason: str | None

    category: CategoryOut

    submitted_at: datetime
    reviewed_at: datetime | None
    reviewed_by_email: str | None   # populated from reviewer relationship

    model_config = {"from_attributes": True}


class AdminEventListOut(BaseModel):
    """Paginated wrapper for admin event lists."""
    items: list[AdminEventOut]
    total: int
    page: int
    limit: int
    pages: int


class ApproveResponse(BaseModel):
    """
    Response body for PATCH /api/admin/events/{id}/approve.
    Confirms the new state and records exactly when the decision was made.
    """
    id: int
    status: EventStatus
    reviewed_by_email: str
    reviewed_at: datetime
    message: str


class RejectResponse(BaseModel):
    """
    Response body for PATCH /api/admin/events/{id}/reject.
    Mirrors ApproveResponse but adds rejection_reason.
    """
    id: int
    status: EventStatus
    rejection_reason: str
    reviewed_by_email: str
    reviewed_at: datetime
    message: str


class RejectPayload(BaseModel):
    """Request body for the reject endpoint."""
    from pydantic import Field, field_validator

    reason: str = Field(
        ...,
        min_length=5,
        max_length=1000,
        description="Human-readable rejection reason. Stored for audit purposes.",
    )

    @field_validator("reason", mode="before")
    @classmethod
    def strip_reason(cls, v: str) -> str:
        return v.strip() if isinstance(v, str) else v
