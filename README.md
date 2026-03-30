# Evently — Event Platform on AWS

Evently is a full-stack event discovery and management platform deployed on AWS using a production-grade, highly available 3-tier architecture. Users can browse and submit events, while administrators manage a review queue and monitor platform analytics.

**Live URL:** http://evently-alb-378031483.us-east-1.elb.amazonaws.com

---

## Architecture Overview

![Architecture Diagram](docs/architecture.png)

The platform is deployed across two AWS Availability Zones (`us-east-1a` and `us-east-1b`) within a custom VPC, following a strict 3-tier design:

| Tier | Components |
|---|---|
| **Public (Entry)** | Internet Gateway, Application Load Balancer (ALB), NAT Gateway |
| **Private (App)** | Auto Scaling Group, 2× EC2 t3.small, Nginx + Uvicorn (FastAPI) |
| **Private (Data)** | RDS MySQL 8.0 Multi-AZ, S3 Deploy Bucket, S3 Media Bucket |

For a full written explanation of the architecture, see [`docs/architecture-writeup.md`](docs/architecture-writeup.md).

---

## Project Structure

```
evently/
├── backend/                  # FastAPI backend
│   ├── app/
│   │   ├── main.py           # Application entry point
│   │   ├── config.py         # Environment config
│   │   ├── database.py       # SQLAlchemy DB connection
│   │   ├── dependencies.py   # Auth dependencies
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── routers/          # API route handlers
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # Business logic layer
│   ├── alembic/              # Database migrations
│   ├── requirements.txt      # Python dependencies
│   ├── seed.py               # Database seeder
│   └── .env.example          # Environment variable template
│
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx           # Root component & routing
│   │   ├── pages/            # Page-level components
│   │   ├── components/       # Reusable UI components
│   │   ├── api/              # Axios API client modules
│   │   ├── context/          # React context (auth)
│   │   ├── hooks/            # Custom React hooks
│   │   └── utils/            # Utility functions
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── .env.example
│
├── deploy/                   # AWS deployment scripts
│   ├── user-data.sh          # EC2 bootstrap script
│   ├── evently.service       # systemd service unit
│   ├── evently-nginx.conf    # Nginx reverse proxy config
│   └── deploy.sh             # Manual deployment helper
│
└── docs/                     # Documentation & assets
    ├── architecture.png      # AWS architecture diagram
    └── architecture-writeup.md
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TailwindCSS, Axios |
| **Backend** | FastAPI, SQLAlchemy, Alembic, Pydantic, Uvicorn |
| **Database** | MySQL 8.0 (Amazon RDS Multi-AZ) |
| **Web Server** | Nginx (reverse proxy) |
| **Storage** | Amazon S3 (deploy artefacts + media uploads) |
| **Compute** | Amazon EC2 t3.small (Ubuntu 24.04 LTS) |
| **Load Balancing** | AWS Application Load Balancer |
| **Scaling** | AWS Auto Scaling Group (min: 2, max: 4) |
| **Networking** | AWS VPC, Public/Private Subnets, NAT Gateway, IGW |
| **Security** | AWS Security Groups (3-tier isolation), IAM Roles |

---

## Features

- **Public** — Browse events by category, search by keyword, view event detail pages
- **Submit** — Submit new events with title, description, date, location, category, and poster image
- **Admin** — Secure login, review and approve/reject pending event submissions
- **Analytics** — Dashboard showing total events, pending reviews, approval rates, and category breakdowns

---

## AWS Infrastructure

| Resource | Value |
|---|---|
| VPC | `vpc-0d9796e9fecf74ab3` (10.0.0.0/16) |
| Region | `us-east-1` |
| ALB DNS | `evently-alb-378031483.us-east-1.elb.amazonaws.com` |
| RDS Endpoint | `evently-db.csrjpkroitdw.us-east-1.rds.amazonaws.com` |
| S3 Deploy | `evently-deploy-ayati-2026` |
| S3 Media | `evently-media-ayati-2026` |
| EC2 Instances | 2× `t3.small` across `us-east-1a` and `us-east-1b` |
| ASG | Min: 2 \| Desired: 2 \| Max: 4 |

---

## Local Development

### Backend

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Fill in your DB and S3 details
alembic upgrade head
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # Set VITE_API_URL
npm run dev
```

---

## Environment Variables

### Backend (`.env`)

```
DATABASE_URL=mysql+pymysql://user:password@host:3306/eventplatform
SECRET_KEY=your-secret-key
AWS_REGION=us-east-1
S3_MEDIA_BUCKET=your-media-bucket
ENVIRONMENT=development
```

### Frontend (`.env.local`)

```
VITE_API_URL=http://localhost:8000
```
