"""
app/routers/analytics.py
------------------------
Admin-only analytics endpoints for the dashboard.

Location: backend/app/routers/analytics.py

All routes require JWT auth, enforced at the router level.
Each endpoint delegates entirely to analytics_service — no query
logic lives here.
"""

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import verify_token
from app.schemas.analytics import SummaryOut, TrendOut, CategoryCount, LocationCount
from app.services import analytics_service

router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"],
    dependencies=[Depends(verify_token)],
)


@router.get(
    "/summary",
    response_model=SummaryOut,
    summary="KPI summary",
    description="Total submitted, approved, rejected, pending, and approval rate. Optionally scoped by date range.",
)
def summary(
    from_date: datetime | None = Query(None, description="Count events submitted on or after this date"),
    to_date:   datetime | None = Query(None, description="Count events submitted on or before this date"),
    db: Session = Depends(get_db),
):
    return analytics_service.get_summary(db, from_date, to_date)


@router.get(
    "/trends",
    response_model=TrendOut,
    summary="Submission trend over time",
    description="Submission, approval, and rejection counts grouped by day, week, or month.",
)
def trends(
    period:    Literal["day", "week", "month"] = Query("week", description="Grouping granularity"),
    from_date: datetime | None = Query(None, description="Start of trend window (UTC)"),
    to_date:   datetime | None = Query(None, description="End of trend window (UTC)"),
    db: Session = Depends(get_db),
):
    return analytics_service.get_trends(db, period, from_date, to_date)


@router.get(
    "/by-category",
    response_model=list[CategoryCount],
    summary="Event count by category",
    description="Total submissions per category, sorted by count descending.",
)
def by_category(
    from_date: datetime | None = Query(None),
    to_date:   datetime | None = Query(None),
    db: Session = Depends(get_db),
):
    return analytics_service.get_by_category(db, from_date, to_date)


@router.get(
    "/by-location",
    response_model=list[LocationCount],
    summary="Top submission locations",
    description="Top N locations by submission count. Default top 10.",
)
def by_location(
    limit:     int              = Query(10, ge=1, le=50, description="Number of locations to return"),
    from_date: datetime | None  = Query(None),
    to_date:   datetime | None  = Query(None),
    db: Session = Depends(get_db),
):
    return analytics_service.get_by_location(db, limit, from_date, to_date)

