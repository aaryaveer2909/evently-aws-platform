"""
app/schemas/analytics.py
-------------------------
Pydantic response schemas for the analytics module.

Location: backend/app/schemas/analytics.py

Schema hierarchy
----------------
AnalyticsDashboardOut          ← returned by GET /api/admin/analytics
  ├── total_submissions: int
  ├── approved_count: int
  ├── rejected_count: int
  ├── pending_count: int
  ├── approval_rate: float
  ├── category_distribution: list[CategoryCount]
  ├── location_distribution: list[LocationCount]
  └── submissions_over_time: list[SubmissionPoint]

The sub-types are also exported individually so the granular endpoints
(/summary, /trends, /by-category, /by-location) keep their own schemas.

Recharts notes
--------------
Every list field is already in the format Recharts expects:
  - category_distribution / location_distribution → BarChart / HorizontalBar
      dataKey="count", nameKey="name"
  - submissions_over_time → LineChart / AreaChart / ComposedChart
      dataKey one of: submitted | approved | rejected
      XAxis dataKey="label"
All numeric fields are plain Python int — no Decimal leakage from MySQL.
"""

from pydantic import BaseModel


# ── Atomic types (also used by granular endpoints) ────────────────────────────

class CategoryCount(BaseModel):
    """One bar in the category distribution chart."""
    name: str           # matches Recharts convention (nameKey="name")
    count: int
    color: str | None = None   # category brand colour for Recharts Cell fill


class LocationCount(BaseModel):
    """One bar in the location distribution chart."""
    name: str       # matches Recharts convention (nameKey="name")
    count: int


class SubmissionPoint(BaseModel):
    """
    One data point on the submissions-over-time line chart.

    label     — x-axis tick, format depends on period:
                  day   → "2026-03-23"
                  week  → "2026-W12"
                  month → "2026-03"
    submitted — total events submitted in this bucket
    approved  — subset that were approved
    rejected  — subset that were rejected
    pending   — submitted − approved − rejected (still awaiting review)
    """
    label: str
    submitted: int
    approved: int
    rejected: int
    pending: int


# ── Unified dashboard response ────────────────────────────────────────────────

class AnalyticsDashboardOut(BaseModel):
    """
    Single response shape for GET /api/admin/analytics.

    All data a React dashboard needs in one round-trip:
      KPI cards    → total_submissions, approved_count, rejected_count,
                     pending_count, approval_rate
      Bar chart    → category_distribution
      Horiz. bar   → location_distribution
      Line chart   → submissions_over_time
    """
    # ── KPI cards ─────────────────────────────────────────────────────────────
    total_submissions: int
    approved_count: int
    rejected_count: int
    pending_count: int
    approval_rate: float        # 0.0–1.0, rounded to 4 decimal places

    # ── Chart data ────────────────────────────────────────────────────────────
    category_distribution: list[CategoryCount]
    location_distribution: list[LocationCount]
    submissions_over_time: list[SubmissionPoint]

    # ── Query metadata ────────────────────────────────────────────────────────
    period: str                 # "day" | "week" | "month" — used by x-axis formatter
    generated_at: str           # ISO-8601 UTC string — for cache-busting / debug


# ── Legacy schemas kept for granular endpoints ────────────────────────────────
# These power /api/analytics/summary, /trends, /by-category, /by-location.

class SummaryOut(BaseModel):
    total_submitted: int
    total_approved: int
    total_rejected: int
    total_pending: int
    approval_rate: float


class TrendPoint(BaseModel):
    label: str
    submitted: int
    approved: int
    rejected: int


class TrendOut(BaseModel):
    period: str
    data: list[TrendPoint]

