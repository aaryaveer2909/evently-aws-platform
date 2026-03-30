"""
app/routers/uploads.py
-----------------------
Two upload endpoints — presign (browser-direct) and server-side multipart.

Location: backend/app/routers/uploads.py

Both endpoints are public (no JWT required) because any visitor submitting
an event needs to upload an image before they have an account.

Security is layered without auth:
  - Presign:  content-type allowlist in schema, S3 URL expires in 5 min,
              S3 bucket policy blocks all writes except via presigned URLs
  - Direct:   file size limit (S3_MAX_UPLOAD_BYTES), extension allowlist,
              server-side libmagic MIME verification

POST /api/uploads/presign
  Flow A — browser uploads directly to S3, backend only generates the URL.
  Best for the event submission form (no server bandwidth used).

POST /api/uploads/image
  Flow B — backend receives the file, validates it, streams it to S3.
  Best when you need server-side control or when CORS presign isn't viable.

Both return image_url — submit this as the "image_url" field in POST /api/events.
"""

from fastapi import APIRouter, File, UploadFile

from app.schemas.upload import (
    DirectUploadResponse,
    PresignRequest,
    PresignResponse,
)
from app.services import s3_service

router = APIRouter(prefix="/uploads", tags=["Uploads"])


# ── Flow A: Presign ────────────────────────────────────────────────────────────

@router.post(
    "/presign",
    response_model=PresignResponse,
    summary="Generate a presigned S3 upload URL",
    description=(
        "Returns a short-lived presigned PUT URL and the permanent image_url. "
        "**Frontend steps:** "
        "(1) Call this endpoint with filename and content_type. "
        "(2) PUT the raw file bytes to presigned_url from the browser using fetch/axios. "
        "(3) Include image_url in the POST /api/events body under the field 'image_url'. "
        "The presigned URL expires after S3_PRESIGN_EXPIRY_SECONDS (default 5 minutes)."
    ),
)
def presign_upload(payload: PresignRequest) -> PresignResponse:
    result = s3_service.generate_presigned_upload_url(
        payload.filename,
        payload.content_type,
    )
    return PresignResponse(**result)


# ── Flow B: Direct server-side upload ─────────────────────────────────────────

@router.post(
    "/image",
    response_model=DirectUploadResponse,
    status_code=201,
    summary="Upload an event image (multipart/form-data)",
    description=(
        "Accepts a multipart file upload, validates it server-side, streams it "
        "to S3, and returns the permanent image_url. "
        "**Validation applied:** file extension allowlist, max size check "
        "(S3_MAX_UPLOAD_BYTES, default 8 MB), server-side MIME type verification "
        "via libmagic (cannot be spoofed by a crafted Content-Type header). "
        "Include the returned image_url as 'image_url' in POST /api/events."
    ),
    responses={
        201: {"description": "Upload successful — image_url is the permanent S3 URL"},
        400: {"description": "Empty file or missing filename"},
        413: {"description": "File exceeds size limit"},
        415: {"description": "File type not allowed (JPEG, PNG, WebP, GIF only)"},
        502: {"description": "S3 upload failed — check AWS credentials and bucket policy"},
    },
)
async def upload_image(
    file: UploadFile = File(
        ...,
        description="Image file to upload. Accepted: JPEG, PNG, WebP, GIF. Max 8 MB.",
    ),
) -> DirectUploadResponse:
    result = await s3_service.upload_image(file)
    return DirectUploadResponse(**result)
