"""
app/models/event.py
-------------------
SQLAlchemy ORM model for the `events` table.

Location: backend/app/models/event.py

Design decisions:
  - `image_url` is stored as a plain VARCHAR. The frontend writes the full
    public URL (from the S3 presign flow) before submission. No server-side
    URL assembly needed at read time.
  - `status` uses a MySQL ENUM via SQLAlchemy's Enum type, backed by the
    Python EventStatus enum so comparisons are always type-safe.
  - `reviewed_by` / `reviewed_at` are nullable — populated only when an
    admin acts on the event.
  - Composite index on (status, event_date) covers the hottest query path:
    approved events sorted by upcoming date for the public browse page.
  - lazy="joined" on category so every event fetch automatically includes
    category data in a single SQL JOIN — avoids N+1 on list endpoints.
"""

import enum
from datetime import datetime

from sqlalchemy import (
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class EventStatus(str, enum.Enum):
    pending  = "pending"
    approved = "approved"
    rejected = "rejected"


class Event(Base):
    __tablename__ = "events"

    # ── Primary key ──────────────────────────────────────────────────────────
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # ── Core fields ──────────────────────────────────────────────────────────
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    event_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)

    # ── Organizer contact ────────────────────────────────────────────────────
    organizer_name: Mapped[str] = mapped_column(String(255), nullable=False)
    organizer_email: Mapped[str] = mapped_column(String(255), nullable=False)

    # ── Media — full public URL stored directly ───────────────────────────────
    # nullable: a submission without a poster image is valid.
    image_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    # ── Workflow status ──────────────────────────────────────────────────────
    status: Mapped[EventStatus] = mapped_column(
        SAEnum(EventStatus, name="eventstatus"),
        nullable=False,
        default=EventStatus.pending,
        server_default=EventStatus.pending.value,
    )
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    # ── Foreign keys ─────────────────────────────────────────────────────────
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False
    )
    reviewed_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("admins.id", ondelete="SET NULL"), nullable=True
    )

    # ── Timestamps ────────────────────────────────────────────────────────────
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # ── Relationships ─────────────────────────────────────────────────────────
    category: Mapped["Category"] = relationship(         # noqa: F821
        "Category", back_populates="events", lazy="joined"
    )
    reviewer: Mapped["Admin | None"] = relationship(     # noqa: F821
        "Admin", back_populates="reviewed_events", lazy="select"
    )

    # ── Indexes ───────────────────────────────────────────────────────────────
    __table_args__ = (
        Index("idx_events_status",          "status"),
        Index("idx_events_category",        "category_id"),
        Index("idx_events_submitted_at",    "submitted_at"),
        Index("idx_events_status_date",     "status", "event_date"),
        Index("idx_events_location_status", "location", "status"),
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Event id={self.id} title={self.title!r} status={self.status.value}>"
