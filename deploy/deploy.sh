#!/bin/bash
# deploy.sh — Evently deployment script for EC2 instances
# Usage:
#   bash deploy.sh setup     — first-time system setup
#   bash deploy.sh backend   — deploy backend only
#   bash deploy.sh frontend  — deploy frontend only
#   bash deploy.sh all       — deploy everything

set -euo pipefail

APP_DIR="/opt/evently"
FRONTEND_DIR="/var/www/evently"
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"

log()  { echo "[INFO]  $*"; }
err()  { echo "[ERROR] $*" >&2; }
die()  { err "$*"; exit 1; }

# ══════════════════════════════════════════════════════════════════════════════
# SETUP — run once on a fresh EC2 instance
# ══════════════════════════════════════════════════════════════════════════════
do_setup() {
    log "=== Starting first-time setup ==="

    export DEBIAN_FRONTEND=noninteractive

    log "Updating packages..."
    sudo apt-get update -qq
    sudo apt-get upgrade -y -qq

    log "Installing system dependencies..."
    sudo apt-get install -y -qq \
        python3.12 python3.12-venv python3-pip \
        nginx \
        libmagic1 \
        mysql-client \
        curl unzip jq

    # Install Node.js 20 via NodeSource
    if ! command -v node &>/dev/null; then
        log "Installing Node.js 20..."
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y -qq nodejs
    fi

    # Create app directory
    sudo mkdir -p "$APP_DIR/backend"
    sudo mkdir -p "$FRONTEND_DIR"

    # Create Python virtualenv
    if [ ! -d "$APP_DIR/venv" ]; then
        log "Creating virtualenv..."
        sudo python3.12 -m venv "$APP_DIR/venv"
    fi

    sudo chown -R ubuntu:ubuntu "$APP_DIR"

    log "=== Setup complete ==="
}

# ══════════════════════════════════════════════════════════════════════════════
# BACKEND
# ══════════════════════════════════════════════════════════════════════════════
do_backend() {
    log "=== Deploying backend ==="

    # Sync backend code
    log "Copying backend code..."
    rsync -a --delete \
        --exclude '__pycache__' \
        --exclude '.env' \
        --exclude '*.pyc' \
        "$REPO_DIR/backend/" "$APP_DIR/backend/"

    # Keep .env if it exists
    if [ ! -f "$APP_DIR/backend/.env" ]; then
        log "WARNING: No .env file found at $APP_DIR/backend/.env"
        log "Copy and edit: cp $APP_DIR/backend/.env.example $APP_DIR/backend/.env"
    fi

    # Install Python dependencies
    log "Installing Python dependencies..."
    "$APP_DIR/venv/bin/pip" install -q -r "$APP_DIR/backend/requirements.txt"

    # Run database migrations
    log "Running migrations..."
    cd "$APP_DIR/backend"
    "$APP_DIR/venv/bin/alembic" upgrade head

    # Install systemd service
    log "Installing systemd service..."
    sudo cp "$REPO_DIR/deploy/evently.service" /etc/systemd/system/evently.service
    sudo systemctl daemon-reload
    sudo systemctl enable evently
    sudo systemctl restart evently

    # Wait for backend to come up
    log "Waiting for backend..."
    for i in {1..15}; do
        if curl -sf http://127.0.0.1:8000/health > /dev/null 2>&1; then
            log "Backend healthy (HTTP 200)"
            return 0
        fi
        sleep 2
    done
    err "Backend did not start within 30s — check: sudo journalctl -u evently -n 50"
    return 1
}

# ══════════════════════════════════════════════════════════════════════════════
# FRONTEND
# ══════════════════════════════════════════════════════════════════════════════
do_frontend() {
    log "=== Deploying frontend ==="

    cd "$REPO_DIR/frontend"

    # Create production env
    cat > .env.production << 'EOF'
VITE_API_BASE_URL=
VITE_APP_NAME=Evently
EOF

    # Install and build
    log "Installing npm dependencies..."
    npm ci --silent

    log "Building React app..."
    npm run build

    # Copy to web root
    log "Copying build to $FRONTEND_DIR..."
    sudo rm -rf "$FRONTEND_DIR"/*
    sudo cp -r dist/* "$FRONTEND_DIR/"

    # Install nginx config
    log "Configuring Nginx..."
    sudo cp "$REPO_DIR/deploy/evently-nginx.conf" /etc/nginx/sites-available/evently
    sudo ln -sf /etc/nginx/sites-available/evently /etc/nginx/sites-enabled/evently
    sudo rm -f /etc/nginx/sites-enabled/default

    sudo nginx -t || die "Nginx config test failed"
    sudo systemctl reload nginx

    log "=== Frontend deployment complete ==="
}

# ══════════════════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════════════════
case "${1:-help}" in
    setup)
        do_setup
        ;;
    backend)
        do_backend
        ;;
    frontend)
        do_frontend
        ;;
    all)
        do_backend
        do_frontend
        ;;
    *)
        echo "Usage: bash deploy.sh {setup|backend|frontend|all}"
        exit 1
        ;;
esac
