"""
app/routers/admin.py
--------------------
Admin-only event review routes.

Location: backend/app/routers/admin.py

All routes in this module require a valid JWT (Bearer token).
The verify_token dependency is applied at the router level via
`dependencies=[Depends(verify_token)]` — no individual route needs to
declare it. The AdminTokenPayload is pulled into individual handlers
only when the admin_id is needed for a write operation.

Route summary (all under /api/admin):
  GET    /api/admin/events              → all events (any status, filterable)
  GET    /api/admin/events/pending      → pending-only queue (oldest first)
  GET    /api/admin/events/{id}         → single event detail (any status)
  PATCH  /api/admin/events/{id}/approve → approve a pending event
  PATCH  /api/admin/events/{id}/reject  → reject with mandatory reason

Route ordering note:
  /events/pending is declared before /events/{id} to prevent FastAPI
  from matching the literal string "pending" as an integer event_id.
"""

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import verify_token, AdminTokenPayload
from app.models.event import EventStatus
from app.schemas.admin import (
    AdminEventOut,
    AdminEventListOut,
    ApproveResponse,
    RejectResponse,
    RejectPayload,
)
from app.services import admin_service

# All routes in this router require a valid JWT — enforced once here.
router = APIRouter(
    prefix="/admin",
    tags=["Admin — Event Review"],
    dependencies=[Depends(verify_token)],
)


# ═══════════════════════════════════════════════════════════════════════════════
# EVENT QUEUE READS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/events",
    response_model=AdminEventListOut,
    summary="List all events (any status)",
    description=(
        "Returns all event submissions, filterable by status. "
        "Useful for the full admin history view. Newest first."
    ),
)
def list_all_events(
    page: int = Query(1, ge=1, description="Page number (1-based)"),
    limit: int = Query(20, ge=1, le=100, description="Results per page (max 100)"),
    status: EventStatus | None = Query(
        None,
        description="Filter by status: pending | approved | rejected",
    ),
    from_date: datetime | None = Query(None, description="Submitted on or after this datetime (UTC)"),
    to_date: datetime | None = Query(None, description="Submitted on or before this datetime (UTC)"),
    db: Session = Depends(get_db),
):
    return admin_service.get_all_events(
        db,
        page=page,
        limit=limit,
        status_filter=status,
        from_date=from_date,
        to_date=to_date,
    )


# ── IMPORTANT: /events/pending before /events/{id} ───────────────────────────

@router.get(
    "/events/pending",
    response_model=AdminEventListOut,
    summary="List pending submissions",
    description=(
        "Returns only pending events, oldest-first (FIFO). "
        "This is the primary review queue view."
    ),
)
def list_pending_events(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Results per page"),
    from_date: datetime | None = Query(None, description="Submitted on or after this date"),
    to_date: datetime | None = Query(None, description="Submitted on or before this date"),
    db: Session = Depends(get_db),
):
    return admin_service.get_pending_events(
        db,
        page=page,
        limit=limit,
        from_date=from_date,
        to_date=to_date,
    )


@router.get(
    "/events/{event_id}",
    response_model=AdminEventOut,
    summary="Get a single event (any status)",
    description="Returns full admin detail for one event, including review history.",
)
def get_event_detail(
    event_id: int,
    db: Session = Depends(get_db),
):
    return admin_service.get_event_detail(db, event_id)


# ═══════════════════════════════════════════════════════════════════════════════
# REVIEW ACTIONS
# ═══════════════════════════════════════════════════════════════════════════════

@router.patch(
    "/events/{event_id}/approve",
    response_model=ApproveResponse,
    summary="Approve a pending event",
    description=(
        "Sets status to 'approved'. The event immediately appears on the public browse page. "
        "Returns HTTP 409 if the event is already approved."
    ),
)
def approve_event(
    event_id: int,
    db: Session = Depends(get_db),
    token: AdminTokenPayload = Depends(verify_token),
):
    return admin_service.approve_event(db, event_id, admin_id=token.admin_id)


@router.patch(
    "/events/{event_id}/reject",
    response_model=RejectResponse,
    summary="Reject a pending event",
    description=(
        "Sets status to 'rejected' with a mandatory reason. "
        "The event will not appear publicly. "
        "Returns HTTP 409 if the event is already approved."
    ),
)
def reject_event(
    event_id: int,
    payload: RejectPayload,
    db: Session = Depends(get_db),
    token: AdminTokenPayload = Depends(verify_token),
):
    return admin_service.reject_event(
        db,
        event_id,
        admin_id=token.admin_id,
        reason=payload.reason,
    )
