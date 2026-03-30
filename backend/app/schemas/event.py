"""
app/schemas/event.py
--------------------
Pydantic v2 request and response schemas for the events module.

Location: backend/app/schemas/event.py

Schema map:
  Public (no auth):
    EventCreate      → POST /api/events          (request body)
    EventSubmitResponse → POST /api/events        (response)
    EventOut         → GET  /api/events           (list item)
    EventDetailOut   → GET  /api/events/{id}      (single, richer)
    EventListOut     → GET  /api/events           (paginated wrapper)

  Admin (JWT required):
    EventAdminOut      → GET /api/events/pending  (list item with review fields)
    EventAdminListOut  → GET /api/events/pending  (paginated wrapper)
    RejectPayload      → PATCH /api/events/{id}/reject (request body)
    EventStatusUpdate  → PATCH approve/reject     (response)

Validation rules applied in EventCreate:
  - title:            1–255 chars, stripped, not blank
  - description:      20–5000 chars, stripped
  - location:         1–255 chars, stripped, not blank
  - organizer_name:   1–255 chars, stripped, not blank
  - organizer_email:  valid email format (pydantic EmailStr)
  - event_date:       must be a future datetime (UTC)
  - category_id:      positive integer
  - image_url:        optional, max 1000 chars; must start with http if provided
"""

from datetime import datetime, timezone
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.models.event import EventStatus
from app.schemas.category import CategoryOut


# ── Helpers ───────────────────────────────────────────────────────────────────

def _now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ── Request schemas ───────────────────────────────────────────────────────────

class EventCreate(BaseModel):
    """
    Body for POST /api/events.
    All string fields are stripped of leading/trailing whitespace by validators.
    """

    title: str = Field(..., min_length=1, max_length=255, description="Event title")
    description: str = Field(..., description="Full event description (20–5000 chars)")
    event_date: datetime = Field(..., description="Event start date/time (must be future, UTC)")
    location: str = Field(..., min_length=1, max_length=255, description="City or venue name")
    organizer_name: str = Field(..., min_length=1, max_length=255, description="Organizer display name")
    organizer_email: EmailStr = Field(..., description="Contact email for the organizer")
    category_id: int = Field(..., gt=0, description="ID from GET /api/categories")
    image_url: str | None = Field(
        default=None,
        max_length=1000,
        description="Full public URL of the event poster image (optional)",
    )

    # ── Field-level validators ────────────────────────────────────────────────

    @field_validator("title", "location", "organizer_name", mode="before")
    @classmethod
    def strip_string(cls, v: str) -> str:
        return v.strip() if isinstance(v, str) else v

    @field_validator("description", mode="before")
    @classmethod
    def strip_description(cls, v: str) -> str:
        return v.strip() if isinstance(v, str) else v

    @field_validator("description")
    @classmethod
    def description_length(cls, v: str) -> str:
        if len(v) < 20:
            raise ValueError("Description must be at least 20 characters.")
        if len(v) > 5000:
            raise ValueError("Description cannot exceed 5000 characters.")
        return v

    @field_validator("event_date")
    @classmethod
    def event_date_must_be_future(cls, v: datetime) -> datetime:
        # Strip tzinfo for comparison — DB stores naive UTC datetimes
        naive = v.replace(tzinfo=None) if v.tzinfo else v
        if naive <= _now_utc():
            raise ValueError("event_date must be a future date and time.")
        return naive

    @field_validator("image_url")
    @classmethod
    def image_url_must_be_http(cls, v: str | None) -> str | None:
        if v is not None and v.strip():
            if not v.strip().startswith(("http://", "https://")):
                raise ValueError("image_url must be a valid HTTP/HTTPS URL.")
            return v.strip()
        return None


class RejectPayload(BaseModel):
    """Body for PATCH /api/events/{id}/reject."""

    reason: str = Field(..., min_length=5, max_length=1000, description="Reason shown to the team")

    @field_validator("reason", mode="before")
    @classmethod
    def strip_reason(cls, v: str) -> str:
        return v.strip() if isinstance(v, str) else v


# ── Response schemas ──────────────────────────────────────────────────────────

class EventSubmitResponse(BaseModel):
    """Returned immediately after a public submission."""
    id: int
    status: EventStatus
    message: str


class EventOut(BaseModel):
    """
    Public-facing event shape — safe to return without auth.
    Organizer email is included so attendees can contact the organiser,
    but rejection_reason and reviewed_at are intentionally excluded.
    """
    id: int
    title: str
    description: str
    event_date: datetime
    location: str
    organizer_name: str
    organizer_email: str
    image_url: str | None
    category: CategoryOut
    submitted_at: datetime

    model_config = {"from_attributes": True}


class EventDetailOut(EventOut):
    """
    Richer single-event response for GET /api/events/{id}.
    Same fields as EventOut for now; extend here when detail view
    needs extra data (e.g. related events, venue map link).
    """
    pass


class EventAdminOut(BaseModel):
    """
    Admin-facing event shape — includes workflow fields.
    Returned only on JWT-protected endpoints.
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

    model_config = {"from_attributes": True}


# ── Paginated wrappers ────────────────────────────────────────────────────────

class EventListOut(BaseModel):
    """Paginated response for GET /api/events."""
    items: list[EventOut]
    total: int
    page: int
    limit: int
    pages: int


class EventAdminListOut(BaseModel):
    """Paginated response for GET /api/events/pending."""
    items: list[EventAdminOut]
    total: int
    page: int
    limit: int
    pages: int


# ── Status-change response ────────────────────────────────────────────────────

class EventStatusUpdate(BaseModel):
    """Returned by approve and reject endpoints."""
    id: int
    status: EventStatus
    rejection_reason: str | None = None
