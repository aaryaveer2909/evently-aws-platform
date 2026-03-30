"""
app/routers/events.py
---------------------
HTTP interface for all event-related endpoints.

Location: backend/app/routers/events.py

IMPORTANT — Route registration order:
  FastAPI matches routes in the order they are registered. The literal route
  GET /events/pending MUST be registered before GET /events/{event_id},
  otherwise FastAPI will interpret "pending" as an integer event_id and
  return a 422 validation error instead of the admin queue.

  Public routes are declared first, with /pending before /{event_id}.

Route summary:
  Public (no auth):
    GET  /api/events               → paginated approved events
    GET  /api/events/pending       ← declared here before /{event_id}!
    GET  /api/events/{event_id}    → single approved event

    POST /api/events               → submit new event (status=pending)

  Admin (JWT required):
    GET    /api/events/pending     → admin review queue
    PATCH  /api/events/{id}/approve
    PATCH  /api/events/{id}/reject
    DELETE /api/events/{id}
"""

from datetime import datetime

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import verify_token, AdminTokenPayload
from app.schemas.event import (
    EventCreate,
    EventDetailOut,
    EventListOut,
    EventAdminListOut,
    EventSubmitResponse,
    EventStatusUpdate,
    RejectPayload,
)
from app.services import event_service

router = APIRouter(prefix="/events", tags=["Events"])


# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC ROUTES  (no authentication required)
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "",
    response_model=EventListOut,
    summary="Browse approved events",
    description=(
        "Returns a paginated list of approved events. "
        "Supports filtering by category, location, date range, and keyword search."
    ),
)
def list_approved_events(
    page: int      = Query(1,    ge=1,          description="Page number (1-based)"),
    limit: int     = Query(12,   ge=1,  le=50,  description="Results per page (max 50)"),
    category_id: int | None  = Query(None,      description="Filter by category id"),
    location: str | None     = Query(None,      description="Filter by location (partial match)"),
    from_date: datetime | None = Query(None,    description="Events on or after this datetime (UTC)"),
    to_date: datetime | None   = Query(None,    description="Events on or before this datetime (UTC)"),
    search: str | None         = Query(None,    description="Full-text search on title and description"),
    db: Session = Depends(get_db),
):
    return event_service.get_approved_events(
        db,
        page=page,
        limit=limit,
        category_id=category_id,
        location=location,
        from_date=from_date,
        to_date=to_date,
        search=search,
    )


# ─────────────────────────────────────────────────────────────────────────────
# CRITICAL: /pending MUST be before /{event_id} — see module docstring above.
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/pending",
    response_model=EventAdminListOut,
    summary="[Admin] List pending submissions",
    description="Returns events awaiting admin review, oldest-first. Requires JWT.",
)
def list_pending_events(
    page: int      = Query(1,    ge=1,           description="Page number"),
    limit: int     = Query(20,   ge=1,  le=100,  description="Results per page"),
    from_date: datetime | None = Query(None,     description="Submitted on or after this date"),
    db: Session    = Depends(get_db),
    token: dict    = Depends(verify_token),
):
    return event_service.get_pending_events(
        db,
        page=page,
        limit=limit,
        from_date=from_date,
    )


@router.get(
    "/{event_id}",
    response_model=EventDetailOut,
    summary="Get a single approved event",
    description="Returns full detail for one approved event. Returns 404 if not found or not yet approved.",
)
def get_event(event_id: int, db: Session = Depends(get_db)):
    return event_service.get_approved_event_by_id(db, event_id)


@router.post(
    "",
    response_model=EventSubmitResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a new event",
    description=(
        "Public endpoint — anyone can submit an event. "
        "The event starts with status='pending' and will not appear publicly "
        "until an admin approves it."
    ),
)
def submit_event(payload: EventCreate, db: Session = Depends(get_db)):
    event = event_service.create_event(db, payload)
    return EventSubmitResponse(
        id=event.id,
        status=event.status,
        message="Your event has been submitted and is pending review.",
    )


# ═══════════════════════════════════════════════════════════════════════════════
# ADMIN ROUTES  (JWT required on all)
# ═══════════════════════════════════════════════════════════════════════════════

@router.patch(
    "/{event_id}/approve",
    response_model=EventStatusUpdate,
    summary="[Admin] Approve an event",
    description="Sets status to 'approved'. The event will immediately appear on the public browse page.",
)
def approve_event(
    event_id: int,
    db: Session = Depends(get_db),
    token: AdminTokenPayload = Depends(verify_token),
):
    admin_id = token.admin_id
    event = event_service.approve_event(db, event_id, admin_id)
    return EventStatusUpdate(id=event.id, status=event.status)


@router.patch(
    "/{event_id}/reject",
    response_model=EventStatusUpdate,
    summary="[Admin] Reject an event",
    description="Sets status to 'rejected' with a mandatory reason. The event will not appear publicly.",
)
def reject_event(
    event_id: int,
    payload: RejectPayload,
    db: Session = Depends(get_db),
    token: AdminTokenPayload = Depends(verify_token),
):
    admin_id = token.admin_id
    event = event_service.reject_event(db, event_id, admin_id, payload.reason)
    return EventStatusUpdate(
        id=event.id,
        status=event.status,
        rejection_reason=event.rejection_reason,
    )


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="[Admin] Delete an event",
    description="Hard-deletes an event. Use for spam or duplicate cleanup. Irreversible.",
)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    token: AdminTokenPayload = Depends(verify_token),
):
    event_service.delete_event(db, event_id)
