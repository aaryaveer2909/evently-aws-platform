"""
app/services/analytics_service.py
-----------------------------------
Aggregation queries for the admin analytics dashboard.

Location: backend/app/services/analytics_service.py

Public surface
--------------
  get_dashboard(db, period, from_date, to_date, location_limit)
      -> AnalyticsDashboardOut          <- used by GET /api/admin/analytics

  get_summary(db, from_date, to_date)  -> SummaryOut
  get_trends(db, period, ...)          -> TrendOut
  get_by_category(db, ...)             -> list[CategoryCount]
  get_by_location(db, ...)             -> list[LocationCount]

Design notes
------------
- All queries use SQLAlchemy Core (select + func). No ORM object loading.
- MySQL DATE_FORMAT drives trend bucketing (use DATE_TRUNC for PostgreSQL).
- category_distribution uses OUTER JOIN so zero-count categories still appear.
- location_distribution filters to approved events only.
- approval_rate denominator = approved + rejected (excludes pending).
- All counts cast to int — MySQL aggregates return Decimal otherwise.
- get_dashboard() runs all queries in the same Session in one call.
"""

from datetime import datetime, timezone

from sqlalchemy import select, func, case, text
from sqlalchemy.orm import Session

from app.models.event import Event, EventStatus
from app.models.category import Category
from app.schemas.analytics import (
    AnalyticsDashboardOut,
    CategoryCount,
    LocationCount,
    SubmissionPoint,
    SummaryOut,
    TrendOut,
    TrendPoint,
)

_PERIOD_FMT = {
    "day":   "%Y-%m-%d",
    "week":  "%x-W%v",
    "month": "%Y-%m",
}


# ---- Unified dashboard -------------------------------------------------------

def get_dashboard(
    db: Session,
    *,
    period:         str             = "week",
    from_date:      datetime | None = None,
    to_date:        datetime | None = None,
    location_limit: int             = 10,
) -> AnalyticsDashboardOut:
    """
    Run all analytics queries in one call and return the unified dashboard
    payload. One DB session, one round-trip from the frontend.
    Called by GET /api/admin/analytics.
    """
    kpi       = _query_kpi(db, from_date, to_date)
    cat_dist  = _query_category_distribution(db, from_date, to_date)
    loc_dist  = _query_location_distribution(db, from_date, to_date, location_limit)
    time_data = _query_submissions_over_time(db, period, from_date, to_date)

    return AnalyticsDashboardOut(
        total_submissions=kpi["total"],
        approved_count=kpi["approved"],
        rejected_count=kpi["rejected"],
        pending_count=kpi["pending"],
        approval_rate=kpi["approval_rate"],
        category_distribution=cat_dist,
        location_distribution=loc_dist,
        submissions_over_time=time_data,
        period=period,
        generated_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    )


# ---- Private query helpers ---------------------------------------------------

def _apply_date_filter(query, from_date, to_date):
    if from_date:
        query = query.where(Event.submitted_at >= from_date)
    if to_date:
        query = query.where(Event.submitted_at <= to_date)
    return query


def _query_kpi(db, from_date, to_date) -> dict:
    q = select(
        func.count(Event.id).label("total"),
        func.sum(case((Event.status == EventStatus.approved, 1), else_=0)).label("approved"),
        func.sum(case((Event.status == EventStatus.rejected, 1), else_=0)).label("rejected"),
        func.sum(case((Event.status == EventStatus.pending,  1), else_=0)).label("pending"),
    )
    q = _apply_date_filter(q, from_date, to_date)
    row = db.execute(q).one()

    total    = int(row.total    or 0)
    approved = int(row.approved or 0)
    rejected = int(row.rejected or 0)
    pending  = int(row.pending  or 0)
    reviewed = approved + rejected

    return {
        "total":         total,
        "approved":      approved,
        "rejected":      rejected,
        "pending":       pending,
        "approval_rate": round(approved / reviewed, 4) if reviewed else 0.0,
    }


def _query_category_distribution(db, from_date, to_date) -> list[CategoryCount]:
    """All submissions grouped by category. OUTER JOIN keeps zero-count rows.
    Includes color_hex so the frontend can render per-category branded bar colours.
    """
    q = (
        select(
            Category.name.label("name"),
            Category.color_hex.label("color"),
            func.count(Event.id).label("count"),
        )
        .outerjoin(Event, Event.category_id == Category.id)
        .group_by(Category.id, Category.name, Category.color_hex)
        .order_by(func.count(Event.id).desc())
    )
    if from_date:
        q = q.where((Event.submitted_at >= from_date) | Event.id.is_(None))
    if to_date:
        q = q.where((Event.submitted_at <= to_date)   | Event.id.is_(None))

    rows = db.execute(q).all()
    return [CategoryCount(name=row.name, count=int(row.count or 0), color=row.color) for row in rows]


def _query_location_distribution(db, from_date, to_date, limit) -> list[LocationCount]:
    """Top N approved-event locations — excludes pending/rejected submissions."""
    q = (
        select(
            Event.location.label("name"),
            func.count(Event.id).label("count"),
        )
        .where(Event.status == EventStatus.approved)
        .group_by(Event.location)
        .order_by(func.count(Event.id).desc())
        .limit(limit)
    )
    q = _apply_date_filter(q, from_date, to_date)
    rows = db.execute(q).all()
    return [LocationCount(name=row.name, count=int(row.count or 0)) for row in rows]


def _query_submissions_over_time(db, period, from_date, to_date) -> list[SubmissionPoint]:
    """
    Per-bucket counts for the line/area chart.
    pending = submitted - approved - rejected (derived, always non-negative).
    """
    fmt       = _PERIOD_FMT.get(period, _PERIOD_FMT["week"])
    label_col = func.date_format(Event.submitted_at, fmt).label("label")

    q = (
        select(
            label_col,
            func.count(Event.id).label("submitted"),
            func.sum(case((Event.status == EventStatus.approved, 1), else_=0)).label("approved"),
            func.sum(case((Event.status == EventStatus.rejected, 1), else_=0)).label("rejected"),
        )
        .group_by(text("label"))
        .order_by(text("label"))
    )
    q = _apply_date_filter(q, from_date, to_date)
    rows = db.execute(q).all()

    return [
        SubmissionPoint(
            label=row.label,
            submitted=int(row.submitted or 0),
            approved=int(row.approved  or 0),
            rejected=int(row.rejected  or 0),
            pending=int(row.submitted or 0) - int(row.approved or 0) - int(row.rejected or 0),
        )
        for row in rows
    ]


# ---- Granular endpoints (kept for individual chart refreshes) ---------------

def get_summary(db, from_date=None, to_date=None) -> SummaryOut:
    kpi = _query_kpi(db, from_date, to_date)
    return SummaryOut(
        total_submitted=kpi["total"],
        total_approved=kpi["approved"],
        total_rejected=kpi["rejected"],
        total_pending=kpi["pending"],
        approval_rate=kpi["approval_rate"],
    )


def get_trends(db, period="week", from_date=None, to_date=None) -> TrendOut:
    points = _query_submissions_over_time(db, period, from_date, to_date)
    return TrendOut(
        period=period,
        data=[TrendPoint(label=p.label, submitted=p.submitted,
                         approved=p.approved, rejected=p.rejected)
              for p in points],
    )


def get_by_category(db, from_date=None, to_date=None) -> list[CategoryCount]:
    return _query_category_distribution(db, from_date, to_date)


def get_by_location(db, limit=10, from_date=None, to_date=None) -> list[LocationCount]:
    return _query_location_distribution(db, from_date, to_date, limit)
