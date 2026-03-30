"""
app/services/event_service.py
------------------------------
All business logic for the events module.

Location: backend/app/services/event_service.py

Responsibilities:
  - Filtering, pagination, and ordering for the public browse query
  - Enforcing that only approved events are visible to the public
  - Creating events (always starts as pending)
  - Admin approve / reject / delete operations
  - Category existence check before insert
  - Centralising 404 raises so routers stay thin

No HTTP objects (Request/Response) are used here. All functions take plain
Python types and SQLAlchemy Sessions, making them testable without a running
server.
"""

from datetime import datetime
from math import ceil

from fastapi import HTTPException, status
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session, joinedload

from app.models.category import Category
from app.models.event import Event, EventStatus
from app.schemas.event import (
    EventCreate,
    EventListOut,
    EventAdminListOut,
)


# ── Internal helpers ──────────────────────────────────────────────────────────

def _get_event_or_404(db: Session, event_id: int) -> Event:
    """
    Fetch an event regardless of status, or raise HTTP 404.
    Used by admin-only operations that need to act on any event.
    """
    event = db.get(Event, event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id={event_id} not found.",
        )
    return event


def _assert_category_exists(db: Session, category_id: int) -> None:
    """Raise HTTP 422 if the submitted category_id does not exist."""
    exists = db.scalar(select(func.count()).where(Category.id == category_id))
    if not exists:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"category_id={category_id} does not exist.",
        )


def _paginate(query, db: Session, page: int, limit: int):
    """
    Execute a count query then the paginated results query.
    Returns (total: int, items: list).
    """
    count_query = select(func.count()).select_from(query.subquery())
    total = db.scalar(count_query) or 0
    items = db.scalars(
        query.offset((page - 1) * limit).limit(limit)
    ).all()
    return total, list(items)


# ── Public service functions ───────────────────────────────────────────────────

def get_approved_events(
    db: Session,
    *,
    page: int = 1,
    limit: int = 12,
    category_id: int | None = None,
    location: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    search: str | None = None,
) -> EventListOut:
    """
    Return paginated, filtered approved events for the public browse page.

    Filters:
      category_id — exact match on category FK
      location    — case-insensitive substring match
      from_date   — event_date >= from_date
      to_date     — event_date <= to_date
      search      — case-insensitive substring match on title OR description

    Ordering: upcoming events first (event_date ASC).
    Only events with status='approved' are returned.
    """
    query = (
        select(Event)
        .where(Event.status == EventStatus.approved)
        .order_by(Event.event_date.asc())
    )

    if category_id is not None:
        query = query.where(Event.category_id == category_id)

    if location:
        query = query.where(Event.location.ilike(f"%{location.strip()}%"))

    if from_date:
        query = query.where(Event.event_date >= from_date)

    if to_date:
        query = query.where(Event.event_date <= to_date)

    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            or_(
                Event.title.ilike(term),
                Event.description.ilike(term),
            )
        )

    total, events = _paginate(query, db, page, limit)

    return EventListOut(
        items=events,           # type: ignore[arg-type]
        total=total,
        page=page,
        limit=limit,
        pages=ceil(total / limit) if total else 1,
    )


def get_approved_event_by_id(db: Session, event_id: int) -> Event:
    """
    Fetch a single approved event for the public detail page.
    Raises HTTP 404 if the event does not exist OR is not yet approved.

    Using approved-only check intentionally: pending/rejected events
    must not be discoverable by the public even if the id is guessed.
    """
    event = db.scalar(
        select(Event)
        .where(Event.id == event_id, Event.status == EventStatus.approved)
    )
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event


def create_event(db: Session, payload: EventCreate) -> Event:
    """
    Persist a new public event submission.

    - Status is forced to 'pending' regardless of what the payload says.
    - category_id is validated against the database before insert.
    - Returns the fully committed Event ORM object (with id + submitted_at).
    """
    _assert_category_exists(db, payload.category_id)

    event = Event(
        title=payload.title,
        description=payload.description,
        event_date=payload.event_date,
        location=payload.location,
        organizer_name=payload.organizer_name,
        organizer_email=str(payload.organizer_email),
        category_id=payload.category_id,
        image_url=payload.image_url,
        status=EventStatus.pending,     # always starts pending
        rejection_reason=None,
        reviewed_by=None,
        reviewed_at=None,
    )

    db.add(event)
    db.commit()
    db.refresh(event)
    return event


# ── Admin service functions ───────────────────────────────────────────────────

def get_pending_events(
    db: Session,
    *,
    page: int = 1,
    limit: int = 20,
    from_date: datetime | None = None,
) -> EventAdminListOut:
    """
    Return paginated pending submissions for the admin review queue.
    Oldest-first (FIFO) so nothing sits unreviewed indefinitely.
    """
    query = (
        select(Event)
        .where(Event.status == EventStatus.pending)
        .order_by(Event.submitted_at.asc())
    )

    if from_date:
        query = query.where(Event.submitted_at >= from_date)

    total, events = _paginate(query, db, page, limit)

    return EventAdminListOut(
        items=events,           # type: ignore[arg-type]
        total=total,
        page=page,
        limit=limit,
        pages=ceil(total / limit) if total else 1,
    )


def approve_event(db: Session, event_id: int, admin_id: int) -> Event:
    """
    Mark an event as approved.

    - Clears any existing rejection_reason (in case it was previously rejected
      and is being re-evaluated — edge case but handled cleanly).
    - Records which admin approved it and when.
    """
    event = _get_event_or_404(db, event_id)

    if event.status == EventStatus.approved:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event is already approved.",
        )

    event.status = EventStatus.approved
    event.reviewed_by = admin_id
    event.reviewed_at = datetime.utcnow()
    event.rejection_reason = None

    db.commit()
    db.refresh(event)
    return event


def reject_event(db: Session, event_id: int, admin_id: int, reason: str) -> Event:
    """
    Mark an event as rejected with a mandatory reason.

    - Reason is stored so the team can review decisions in analytics.
    - An already-rejected event can be re-rejected (reason updated).
    """
    event = _get_event_or_404(db, event_id)

    if event.status == EventStatus.approved:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot reject an already-approved event.",
        )

    event.status = EventStatus.rejected
    event.reviewed_by = admin_id
    event.reviewed_at = datetime.utcnow()
    event.rejection_reason = reason

    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """
    Hard-delete an event by id.
    Used by admins for spam/duplicate cleanup.
    Raises HTTP 404 if not found.
    """
    event = _get_event_or_404(db, event_id)
    db.delete(event)
    db.commit()
