"""
app/services/admin_service.py
------------------------------
Business logic for the admin event review workflow.

Location: backend/app/services/admin_service.py

Responsibilities:
  - Fetching events for the admin queue (all statuses, filterable)
  - Approving events with full audit trail
  - Rejecting events with mandatory reason and full audit trail
  - Building AdminEventOut shapes that include reviewer email

Separation of concerns:
  - This service is intentionally separate from event_service.py.
    event_service handles public-facing reads and public submission.
    admin_service owns the review workflow exclusively.
  - No HTTP Request/Response objects — pure Python + SQLAlchemy.
    This makes every function independently testable.

reviewed_at / updated_at handling:
  - The Event model has `reviewed_at` (DateTime, nullable).
  - It is set to datetime.utcnow() at the moment of approve or reject.
  - This is the canonical "updated_at" for the review workflow.
  - We deliberately do NOT add a generic `updated_at` column — only
    review actions timestamp themselves, not arbitrary field edits.
"""

from datetime import datetime
from math import ceil

from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session, joinedload

from app.models.admin import Admin
from app.models.event import Event, EventStatus
from app.schemas.admin import (
    AdminEventOut,
    AdminEventListOut,
    ApproveResponse,
    RejectResponse,
)


# ── Internal helpers ──────────────────────────────────────────────────────────

def _get_event_or_404(db: Session, event_id: int) -> Event:
    """
    Load an event with its category and reviewer eagerly.
    Raises HTTP 404 if the event does not exist.
    """
    event = db.scalar(
        select(Event)
        .options(
            joinedload(Event.category),
            joinedload(Event.reviewer),
        )
        .where(Event.id == event_id)
    )
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id={event_id} not found.",
        )
    return event


def _get_admin_or_404(db: Session, admin_id: int) -> Admin:
    admin = db.get(Admin, admin_id)
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Admin with id={admin_id} not found.",
        )
    return admin


def _to_admin_event_out(event: Event) -> AdminEventOut:
    """
    Map an Event ORM object → AdminEventOut schema.
    Populates reviewed_by_email from the loaded reviewer relationship.
    """
    return AdminEventOut(
        id=event.id,
        title=event.title,
        description=event.description,
        event_date=event.event_date,
        location=event.location,
        organizer_name=event.organizer_name,
        organizer_email=event.organizer_email,
        image_url=event.image_url,
        status=event.status,
        rejection_reason=event.rejection_reason,
        category=event.category,
        submitted_at=event.submitted_at,
        reviewed_at=event.reviewed_at,
        reviewed_by_email=event.reviewer.email if event.reviewer else None,
    )


def _paginate_events(
    db: Session,
    query,
    page: int,
    limit: int,
) -> tuple[int, list[Event]]:
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    events = db.scalars(
        query
        .options(joinedload(Event.category), joinedload(Event.reviewer))
        .offset((page - 1) * limit)
        .limit(limit)
    ).unique().all()
    return total, list(events)


# ── Queue queries ─────────────────────────────────────────────────────────────

def get_pending_events(
    db: Session,
    *,
    page: int = 1,
    limit: int = 20,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
) -> AdminEventListOut:
    """
    Return pending events for the admin review queue, oldest-first (FIFO).

    Filters:
      from_date — submitted_at >= from_date
      to_date   — submitted_at <= to_date
    """
    query = (
        select(Event)
        .where(Event.status == EventStatus.pending)
        .order_by(Event.submitted_at.asc())
    )

    if from_date:
        query = query.where(Event.submitted_at >= from_date)
    if to_date:
        query = query.where(Event.submitted_at <= to_date)

    total, events = _paginate_events(db, query, page, limit)

    return AdminEventListOut(
        items=[_to_admin_event_out(e) for e in events],
        total=total,
        page=page,
        limit=limit,
        pages=ceil(total / limit) if total else 1,
    )


def get_all_events(
    db: Session,
    *,
    page: int = 1,
    limit: int = 20,
    status_filter: EventStatus | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
) -> AdminEventListOut:
    """
    Return events of any status for the admin full-history view.
    Newest submissions first.

    Filters:
      status_filter — one of pending/approved/rejected (optional)
      from_date     — submitted_at >= from_date
      to_date       — submitted_at <= to_date
    """
    query = (
        select(Event)
        .order_by(Event.submitted_at.desc())
    )

    if status_filter is not None:
        query = query.where(Event.status == status_filter)
    if from_date:
        query = query.where(Event.submitted_at >= from_date)
    if to_date:
        query = query.where(Event.submitted_at <= to_date)

    total, events = _paginate_events(db, query, page, limit)

    return AdminEventListOut(
        items=[_to_admin_event_out(e) for e in events],
        total=total,
        page=page,
        limit=limit,
        pages=ceil(total / limit) if total else 1,
    )


def get_event_detail(db: Session, event_id: int) -> AdminEventOut:
    """Return a single event (any status) for the admin detail/preview view."""
    event = _get_event_or_404(db, event_id)
    return _to_admin_event_out(event)


# ── Review actions ────────────────────────────────────────────────────────────

def approve_event(
    db: Session,
    event_id: int,
    admin_id: int,
) -> ApproveResponse:
    """
    Approve a pending event.

    Rules:
      - Only pending events can be approved.
        Approving an already-approved event returns HTTP 409.
      - reviewed_at is set to the current UTC time (the canonical updated_at).
      - reviewed_by is set to the acting admin's id.
      - Any prior rejection_reason is cleared.

    Returns ApproveResponse with full confirmation including reviewed_at.
    """
    event = _get_event_or_404(db, event_id)
    admin = _get_admin_or_404(db, admin_id)

    if event.status == EventStatus.approved:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event id={event_id} is already approved.",
        )

    now = datetime.utcnow()

    event.status           = EventStatus.approved
    event.reviewed_by      = admin.id
    event.reviewed_at      = now
    event.rejection_reason = None           # clear any prior rejection

    db.commit()
    db.refresh(event)

    return ApproveResponse(
        id=event.id,
        status=event.status,
        reviewed_by_email=admin.email,
        reviewed_at=event.reviewed_at,
        message=f"Event '{event.title}' approved successfully.",
    )


def reject_event(
    db: Session,
    event_id: int,
    admin_id: int,
    reason: str,
) -> RejectResponse:
    """
    Reject a pending event with a mandatory reason.

    Rules:
      - Approved events cannot be rejected (HTTP 409).
        Re-rejection of an already-rejected event IS allowed —
        the reason is updated and reviewed_at is refreshed.
      - reviewed_at is set to the current UTC time.
      - reviewed_by is set to the acting admin's id.

    Returns RejectResponse with full confirmation including reviewed_at.
    """
    event = _get_event_or_404(db, event_id)
    admin = _get_admin_or_404(db, admin_id)

    if event.status == EventStatus.approved:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event id={event_id} is already approved and cannot be rejected.",
        )

    now = datetime.utcnow()

    event.status           = EventStatus.rejected
    event.reviewed_by      = admin.id
    event.reviewed_at      = now
    event.rejection_reason = reason

    db.commit()
    db.refresh(event)

    return RejectResponse(
        id=event.id,
        status=event.status,
        rejection_reason=event.rejection_reason,
        reviewed_by_email=admin.email,
        reviewed_at=event.reviewed_at,
        message=f"Event '{event.title}' rejected.",
    )
