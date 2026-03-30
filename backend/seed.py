"""
Seed script — run once after migrations to populate reference data.

Usage:
    python seed.py
    python seed.py --admin-email admin@example.com --admin-password secret
"""
import argparse
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal
from app.models.category import Category
from app.models.admin import Admin
from app.services.auth_service import hash_password

CATEGORIES = [
    {"name": "Music",       "slug": "music",       "color_hex": "#534AB7"},
    {"name": "Sports",      "slug": "sports",      "color_hex": "#0F6E56"},
    {"name": "Arts",        "slug": "arts",        "color_hex": "#993C1D"},
    {"name": "Food",        "slug": "food",        "color_hex": "#854F0B"},
    {"name": "Tech",        "slug": "tech",        "color_hex": "#185FA5"},
    {"name": "Community",   "slug": "community",   "color_hex": "#3B6D11"},
    {"name": "Education",   "slug": "education",   "color_hex": "#993556"},
    {"name": "Health",      "slug": "health",      "color_hex": "#A32D2D"},
    {"name": "Environment", "slug": "environment", "color_hex": "#27500A"},
    {"name": "Other",       "slug": "other",       "color_hex": "#5F5E5A"},
]


def seed_categories(db) -> None:
    existing = {c.slug for c in db.query(Category).all()}
    new_cats = [
        Category(**cat) for cat in CATEGORIES if cat["slug"] not in existing
    ]
    if new_cats:
        db.add_all(new_cats)
        db.commit()
        print(f"  ✓ Inserted {len(new_cats)} categories.")
    else:
        print("  — Categories already seeded, skipping.")


def seed_admin(db, email: str, password: str) -> None:
    existing = db.query(Admin).filter(Admin.email == email).first()
    if existing:
        print(f"  — Admin '{email}' already exists, skipping.")
        return
    admin = Admin(email=email, password_hash=hash_password(password))
    db.add(admin)
    db.commit()
    print(f"  ✓ Admin created: {email}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the database.")
    parser.add_argument("--admin-email",    default="admin@eventplatform.com")
    parser.add_argument("--admin-password", default="changeme123")
    args = parser.parse_args()

    print("Seeding database...")
    db = SessionLocal()
    try:
        seed_categories(db)
        seed_admin(db, args.admin_email, args.admin_password)
        print("Done.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
