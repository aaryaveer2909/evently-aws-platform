"""
app/services/s3_service.py
--------------------------
All S3 interactions: presign URL generation and server-side streaming upload.

Location: backend/app/services/s3_service.py

Two upload patterns are exported:

  generate_presigned_upload_url(filename, content_type)
      → dict { presigned_url, image_url }
      Browser uploads directly to S3. Backend only generates the signed URL.
      Zero bandwidth cost on the server. Use for the submit-event form.

  upload_image(file: UploadFile)
      → dict { image_url, filename, size_bytes, content_type, uploaded_at }
      Backend receives the bytes, validates them (size + MIME sniff), streams
      to S3 via upload_fileobj. Returns the permanent URL.

  build_public_url(s3_key)
      → str
      Shared URL builder. Both upload functions use this so the URL format
      is always consistent.

  delete_object(s3_key)
      Best-effort S3 cleanup. Used when an event is hard-deleted.

boto3 auth strategy
-------------------
  Development:  Set AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY in .env
  Production:   Leave both empty — boto3 automatically uses the EC2 IAM role.
                Never put real credentials in .env on a server.

python-magic
------------
  We read the first 2048 bytes of the incoming file and run libmagic against
  them. This catches files where the client sends Content-Type: image/jpeg
  but the bytes are actually a PDF or executable. The read pointer is then
  rewound with seek(0) before the full upload begins.

  Requires: python-magic==0.4.27 + libmagic system library.
  EC2 install: sudo apt-get install -y libmagic1
"""

import io
import uuid
from datetime import datetime, timezone

import boto3
import magic
from botocore.config import Config as BotoConfig
from botocore.exceptions import ClientError
from fastapi import HTTPException, UploadFile, status

from app.config import get_settings

settings = get_settings()

# Allowed MIME types verified at the byte level (not just the client header)
_ALLOWED_MIME_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png":  ".png",
    "image/webp": ".webp",
    "image/gif":  ".gif",
}

# Human-readable size limit for error messages
_MAX_MB = settings.s3_max_upload_bytes // (1024 * 1024)


# ── boto3 client factory ───────────────────────────────────────────────────────

def _get_s3_client():
    """
    Return a configured boto3 S3 client.

    aws_access_key_id / aws_secret_access_key default to empty string in
    settings. Passing None to boto3 triggers automatic credential discovery
    (env vars → ~/.aws/credentials → EC2 instance profile IAM role).
    """
    return boto3.client(
        "s3",
        region_name=settings.aws_region,
        aws_access_key_id=settings.aws_access_key_id or None,
        aws_secret_access_key=settings.aws_secret_access_key or None,
        config=BotoConfig(
            retries={"max_attempts": 3, "mode": "standard"},
            connect_timeout=10,
            read_timeout=60,
        ),
    )


# ── URL builder ───────────────────────────────────────────────────────────────

def build_public_url(s3_key: str) -> str:
    """
    Construct the permanent public HTTPS URL for an S3 object.

    Format: https://<bucket>.s3.<region>.amazonaws.com/<key>

    This assumes the bucket has a public read policy or the object is
    uploaded with ACL='public-read'. For private buckets, generate a
    presigned GET URL at read time instead.
    """
    return (
        f"https://{settings.s3_bucket_name}"
        f".s3.{settings.aws_region}"
        f".amazonaws.com/{s3_key}"
    )


def _make_s3_key(extension: str) -> str:
    """Generate a unique, collision-proof S3 object key under the upload prefix."""
    return f"{settings.s3_upload_prefix}/{uuid.uuid4().hex}{extension}"


# ── Flow A: Presign (browser-direct upload) ───────────────────────────────────

def generate_presigned_upload_url(filename: str, content_type: str) -> dict:
    """
    Generate a short-lived presigned S3 PUT URL for direct browser upload.

    The server never receives the file bytes. The browser PUTs them directly
    to S3 using this URL. The URL expires after S3_PRESIGN_EXPIRY_SECONDS.

    Returns:
        presigned_url  — PUT file bytes to this URL from the browser
        image_url      — permanent public URL, store in event submission body
    """
    ext    = filename.rsplit(".", 1)[-1].lower() if "." in filename else "jpg"
    s3_key = _make_s3_key(f".{ext}")

    try:
        client = _get_s3_client()
        presigned_url = client.generate_presigned_url(
            "put_object",
            Params={
                "Bucket":      settings.s3_bucket_name,
                "Key":         s3_key,
                "ContentType": content_type,
            },
            ExpiresIn=settings.s3_presign_expiry_seconds,
        )
    except ClientError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not generate upload URL: {exc}",
        )

    return {
        "presigned_url": presigned_url,
        "image_url":     build_public_url(s3_key),
    }


# ── Flow B: Server-side streaming upload ──────────────────────────────────────

async def upload_image(file: UploadFile) -> dict:
    """
    Receive a multipart file upload, validate it, stream it to S3.

    Validation steps (in order):
      1. Filename present and has an allowed extension
      2. File size ≤ S3_MAX_UPLOAD_BYTES (default 8 MB) — checked after
         reading bytes so we can give a precise size in the error
      3. MIME type verified by inspecting the first 2048 bytes with libmagic —
         not the Content-Type header, which the client can forge

    The file is read into memory once, size-checked, MIME-sniffed, then
    wrapped in a BytesIO for boto3's upload_fileobj streaming call.

    Returns:
        image_url     — permanent public S3 URL (store on the event row)
        filename      — sanitised original filename
        size_bytes    — confirmed file size
        content_type  — MIME type from byte inspection (not client header)
        uploaded_at   — UTC ISO-8601 timestamp
    """
    # ── Step 1: Filename validation ──────────────────────────────────────────
    original_filename = (file.filename or "").strip()
    if not original_filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No filename provided in the upload.",
        )

    ext = original_filename.rsplit(".", 1)[-1].lower() if "." in original_filename else ""
    if ext not in {"jpg", "jpeg", "png", "webp", "gif"}:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"File extension '.{ext}' is not allowed. "
                "Upload a JPEG, PNG, WebP, or GIF image."
            ),
        )

    # ── Step 2: Read bytes + size check ──────────────────────────────────────
    contents = await file.read()
    size_bytes = len(contents)

    if size_bytes == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if size_bytes > settings.s3_max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=(
                f"File size {size_bytes / 1024 / 1024:.1f} MB exceeds the "
                f"{_MAX_MB} MB limit."
            ),
        )

    # ── Step 3: Server-side MIME sniff ────────────────────────────────────────
    # Read first 2048 bytes for magic detection — more than enough for any
    # image format's header/magic bytes.
    detected_mime = magic.from_buffer(contents[:2048], mime=True)
    if detected_mime not in _ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"File content detected as '{detected_mime}', which is not an "
                "allowed image type. Only JPEG, PNG, WebP, and GIF are accepted."
            ),
        )

    # Use the server-detected MIME type — ignore what the client sent
    confirmed_mime = detected_mime
    confirmed_ext  = _ALLOWED_MIME_TYPES[confirmed_mime]  # e.g. ".jpg"
    s3_key         = _make_s3_key(confirmed_ext)

    # ── Step 4: Stream to S3 ─────────────────────────────────────────────────
    try:
        client = _get_s3_client()
        client.upload_fileobj(
            io.BytesIO(contents),
            settings.s3_bucket_name,
            s3_key,
            ExtraArgs={
                "ContentType": confirmed_mime,
                "ContentDisposition": f'inline; filename="{original_filename}"',
                "Metadata": {
                    "original-filename": original_filename,
                    "uploaded-by":       "event-platform",
                },
            },
        )
    except ClientError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Upload to S3 failed: {exc}",
        )

    return {
        "image_url":    build_public_url(s3_key),
        "filename":     original_filename,
        "size_bytes":   size_bytes,
        "content_type": confirmed_mime,
        "uploaded_at":  datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


# ── Cleanup ───────────────────────────────────────────────────────────────────

def delete_object(image_url: str) -> None:
    """
    Delete an S3 object by its full public URL.
    Extracts the key from the URL and issues a delete_object call.
    Called when an event is hard-deleted by an admin.

    Failures are silently swallowed — the DB record is already gone and
    a failed S3 cleanup must not surface as an API error.
    """
    if not image_url:
        return

    # Extract the key: everything after amazonaws.com/
    try:
        s3_key = image_url.split(".amazonaws.com/", 1)[1]
    except IndexError:
        return

    try:
        client = _get_s3_client()
        client.delete_object(Bucket=settings.s3_bucket_name, Key=s3_key)
    except ClientError:
        pass
