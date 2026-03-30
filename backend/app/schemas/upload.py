"""
app/schemas/upload.py
---------------------
Pydantic schemas for both upload endpoints.

Location: backend/app/schemas/upload.py

Two upload flows are supported:

  Flow A — Presign (browser-direct, no server file transfer):
    Request:  POST /api/uploads/presign   { filename, content_type }
    Response: PresignResponse             { presigned_url, image_url }
    Browser PUTs bytes directly to S3 — backend never touches the file.
    Best for large files and low-latency uploads.

  Flow B — Direct server upload (multipart/form-data):
    Request:  POST /api/uploads/image     multipart file field "file"
    Response: DirectUploadResponse        { image_url, filename, size_bytes,
                                            content_type, uploaded_at }
    Backend receives bytes, validates them, streams to S3, returns URL.
    Best for simple form submissions and when CORS presign isn't available.

Both flows return image_url — the permanent public S3 URL that should be
stored as-is in the event submission body under the field "image_url".
"""

from datetime import datetime
from pydantic import BaseModel, Field, field_validator

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
ALLOWED_EXTENSIONS    = {"jpg", "jpeg", "png", "webp", "gif"}


# ── Flow A: Presign ────────────────────────────────────────────────────────────

class PresignRequest(BaseModel):
    filename:     str = Field(..., description="Original filename — extension determines S3 key suffix")
    content_type: str = Field(..., description="MIME type: image/jpeg | image/png | image/webp | image/gif")

    @field_validator("filename", mode="before")
    @classmethod
    def validate_filename(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("filename cannot be blank.")
        ext = v.rsplit(".", 1)[-1].lower() if "." in v else ""
        if ext not in ALLOWED_EXTENSIONS:
            raise ValueError(f"File extension '.{ext}' not allowed. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}")
        return v

    @field_validator("content_type")
    @classmethod
    def validate_content_type(cls, v: str) -> str:
        if v not in ALLOWED_CONTENT_TYPES:
            allowed = ", ".join(sorted(ALLOWED_CONTENT_TYPES))
            raise ValueError(f"Unsupported MIME type. Allowed: {allowed}")
        return v


class PresignResponse(BaseModel):
    """
    Returned by POST /api/uploads/presign.

    presigned_url — PUT file bytes here directly from the browser (expires soon).
    image_url     — The permanent public URL. Store this and submit in the event body.
    """
    presigned_url: str
    image_url:     str


# ── Flow B: Direct server-side upload ─────────────────────────────────────────

class DirectUploadResponse(BaseModel):
    """
    Returned by POST /api/uploads/image.

    image_url    — Permanent public S3 URL. Submit this as "image_url" in
                   the POST /api/events body. Same field name as Flow A.
    filename     — Sanitised filename stored as S3 object metadata.
    size_bytes   — Confirmed file size after upload.
    content_type — MIME type confirmed by server-side byte inspection,
                   not just the Content-Type header the client sent.
    uploaded_at  — UTC ISO-8601 timestamp of when the upload completed.
    """
    image_url:    str
    filename:     str
    size_bytes:   int
    content_type: str
    uploaded_at:  str


# ── Shared error shape ─────────────────────────────────────────────────────────

class UploadErrorResponse(BaseModel):
    """Standard error body for upload validation failures (HTTP 400/413/415/502)."""
    detail:    str
    field:     str | None = None   # "file" | "content_type" | "size"
    max_bytes: int | None = None   # populated on 413 responses
