# S3 Bucket Setup Reference
# ==========================
# Apply these configurations to your S3 bucket before testing uploads.
# All values assume bucket name: your-bucket-name (replace with your actual name).

# ── 1. Bucket CORS Configuration ─────────────────────────────────────────────
# Required for Flow A (presign): allows the browser to PUT directly to S3.
# Apply via: AWS Console → S3 → your-bucket → Permissions → CORS

[
  {
    "AllowedHeaders": ["Content-Type", "Content-Disposition"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedOrigins": [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://your-production-domain.com"
    ],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]


# ── 2. Bucket Policy (public read for uploaded images) ────────────────────────
# Allows anyone to GET objects in the uploads/ prefix (the event poster images).
# The rest of the bucket remains private.
# Apply via: AWS Console → S3 → your-bucket → Permissions → Bucket Policy

{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadUploads",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::your-bucket-name/uploads/*"
    }
  ]
}


# ── 3. IAM Policy for the EC2 Instance Role ───────────────────────────────────
# Attach this to the IAM role assigned to your EC2 instance.
# This lets the backend upload, delete, and generate presigned URLs
# WITHOUT hardcoding AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY.
# Leave those .env vars empty in production and boto3 uses this role automatically.
# Apply via: AWS Console → IAM → Roles → your-ec2-role → Attach Policies → Create inline policy

{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EventPlatformS3Access",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name/uploads/*"
    },
    {
      "Sid": "EventPlatformS3Presign",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::your-bucket-name"
    }
  ]
}


# ── 4. EC2 System Dependency ──────────────────────────────────────────────────
# python-magic requires the libmagic native library for server-side MIME detection.
# Run this once on your EC2 instance during setup:

#   sudo apt-get update && sudo apt-get install -y libmagic1

# On Amazon Linux / RHEL:
#   sudo yum install -y file-devel


# ── 5. Block Public Access Settings ──────────────────────────────────────────
# Only the uploads/ prefix needs public read (handled by bucket policy above).
# Keep "Block all public access" ON, then the bucket policy EXCEPTION handles
# the uploads/ prefix. This is the safest configuration.
#
# Note: You must disable "Block public access" at the bucket level for the
# bucket policy to grant public read. In AWS Console:
#   S3 → your-bucket → Permissions → Block public access → Edit
#   Uncheck "Block public policy" only.
#   Leave "Block public ACLs" checked — we do not use ACLs.
