#!/bin/bash
# ══════════════════════════════════════════════════════════════════════════════
# EC2 USER-DATA — runs automatically on every new instance launched by ASG
#
# BEFORE CREATING THE LAUNCH TEMPLATE, replace the placeholder values below:
#   __S3_BUCKET__        → your S3 bucket name (e.g. evently-deploy-2026)
#   __RDS_ENDPOINT__     → your RDS endpoint (e.g. evently-db.xxxxx.us-east-1.rds.amazonaws.com)
#   __DB_PASSWORD__      → the password you set for evently_user
#   __JWT_SECRET__       → generate with: python3 -c "import secrets; print(secrets.token_hex(32))"
#   __S3_MEDIA_BUCKET__  → your S3 media bucket name (e.g. evently-media-2026)
#   __ALB_DNS__          → your ALB DNS name (fill in AFTER creating the ALB)
# ══════════════════════════════════════════════════════════════════════════════
set -euo pipefail
exec > >(tee /var/log/user-data.log) 2>&1

echo "=== Evently user-data starting at $(date) ==="

export DEBIAN_FRONTEND=noninteractive

# ── 1. System packages ───────────────────────────────────────────────────────
apt-get update -qq
apt-get install -y -qq \
    python3.12 python3.12-venv python3-pip \
    nginx libmagic1 mysql-client curl unzip jq awscli rsync

# Node.js 20
if ! command -v node &>/dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y -qq nodejs
fi

# ── 2. Download project from S3 ──────────────────────────────────────────────
mkdir -p /home/ubuntu/evently
cd /home/ubuntu
aws s3 cp s3://__S3_BUCKET__/evently-project.zip /home/ubuntu/evently-project.zip
unzip -o /home/ubuntu/evently-project.zip -d /home/ubuntu/evently
chown -R ubuntu:ubuntu /home/ubuntu/evently

# ── 3. Setup directories & venv ──────────────────────────────────────────────
mkdir -p /opt/evently/backend
mkdir -p /var/www/evently

if [ ! -d /opt/evently/venv ]; then
    python3.12 -m venv /opt/evently/venv
fi
chown -R ubuntu:ubuntu /opt/evently

# ── 4. Create backend .env ────────────────────────────────────────────────────
cat > /opt/evently/backend/.env << 'ENVEOF'
DATABASE_URL=mysql+pymysql://evently_user:__DB_PASSWORD__@__RDS_ENDPOINT__:3306/eventplatform
JWT_SECRET_KEY=__JWT_SECRET__
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=60
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET_NAME=__S3_MEDIA_BUCKET__
S3_PRESIGN_EXPIRY_SECONDS=300
S3_MAX_UPLOAD_BYTES=8388608
S3_UPLOAD_PREFIX=uploads
APP_ENV=production
ALLOWED_ORIGINS=http://__ALB_DNS__
ENVEOF

chmod 600 /opt/evently/backend/.env
chown ubuntu:ubuntu /opt/evently/backend/.env

# ── 5. Deploy backend ────────────────────────────────────────────────────────
cd /home/ubuntu/evently

rsync -a --delete \
    --exclude '__pycache__' \
    --exclude '.env' \
    --exclude '*.pyc' \
    backend/ /opt/evently/backend/

/opt/evently/venv/bin/pip install -q -r /opt/evently/backend/requirements.txt

# Run migrations (safe to run on multiple instances — idempotent)
cd /opt/evently/backend
/opt/evently/venv/bin/alembic upgrade head || echo "Migration may have been run by another instance"

# Install and start systemd service
cp /home/ubuntu/evently/deploy/evently.service /etc/systemd/system/evently.service
systemctl daemon-reload
systemctl enable evently
systemctl start evently

# ── 6. Deploy frontend ───────────────────────────────────────────────────────
cd /home/ubuntu/evently/frontend

cat > .env.production << 'EOF'
VITE_API_BASE_URL=
VITE_APP_NAME=Evently
EOF

npm ci --silent
npm run build
cp -r dist/* /var/www/evently/

# ── 7. Configure Nginx ───────────────────────────────────────────────────────
cp /home/ubuntu/evently/deploy/evently-nginx.conf /etc/nginx/sites-available/evently
ln -sf /etc/nginx/sites-available/evently /etc/nginx/sites-enabled/evently
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

# ── 8. Wait for backend health ────────────────────────────────────────────────
echo "Waiting for backend to start..."
for i in {1..20}; do
    if curl -sf http://127.0.0.1:8000/health > /dev/null 2>&1; then
        echo "Backend healthy!"
        break
    fi
    sleep 3
done

echo "=== Evently user-data complete at $(date) ==="
