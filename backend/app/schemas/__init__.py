from app.schemas.event import (
    EventCreate,
    EventOut,
    EventDetailOut,
    EventAdminOut,
    EventListOut,
    EventAdminListOut,
    EventSubmitResponse,
    EventStatusUpdate,
    RejectPayload,
)
from app.schemas.admin import (
    LoginRequest,
    TokenResponse,
    AdminOut,
    AdminEventOut,
    AdminEventListOut,
    ApproveResponse,
    RejectResponse,
    RejectPayload as AdminRejectPayload,
)
from app.schemas.analytics import (
    AnalyticsDashboardOut,
    CategoryCount,
    LocationCount,
    SubmissionPoint,
    SummaryOut,
    TrendOut,
    TrendPoint,
)
from app.schemas.upload import PresignRequest, PresignResponse, DirectUploadResponse, UploadErrorResponse
from app.schemas.category import CategoryOut

__all__ = [
    # Event (public)
    "EventCreate", "EventOut", "EventDetailOut", "EventAdminOut",
    "EventListOut", "EventAdminListOut", "EventSubmitResponse",
    "EventStatusUpdate", "RejectPayload",
    # Admin
    "LoginRequest", "TokenResponse", "AdminOut",
    "AdminEventOut", "AdminEventListOut",
    "ApproveResponse", "RejectResponse", "AdminRejectPayload",
    # Analytics
    "AnalyticsDashboardOut", "CategoryCount", "LocationCount",
    "SubmissionPoint", "SummaryOut", "TrendOut", "TrendPoint",
    # Upload
    "PresignRequest", "PresignResponse", "DirectUploadResponse", "UploadErrorResponse",
    # Reference
    "CategoryOut",
]
