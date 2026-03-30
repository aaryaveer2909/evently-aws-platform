"""create events tables

Revision ID: 0001
Revises:
Create Date: 2026-03-23

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── admins ────────────────────────────────────────────────────────────────
    op.create_table(
        "admins",
        sa.Column("id",            sa.Integer(),     nullable=False, autoincrement=True),
        sa.Column("email",         sa.String(255),   nullable=False),
        sa.Column("password_hash", sa.String(255),   nullable=False),
        sa.Column("created_at",    sa.DateTime(),    server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email", name="uq_admins_email"),
    )
    op.create_index("ix_admins_email", "admins", ["email"])

    # ── categories ────────────────────────────────────────────────────────────
    op.create_table(
        "categories",
        sa.Column("id",        sa.Integer(),   nullable=False, autoincrement=True),
        sa.Column("name",      sa.String(100), nullable=False),
        sa.Column("slug",      sa.String(100), nullable=False),
        sa.Column("color_hex", sa.String(7),   nullable=False, server_default="#888780"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name", name="uq_categories_name"),
        sa.UniqueConstraint("slug", name="uq_categories_slug"),
    )
    op.create_index("ix_categories_slug", "categories", ["slug"])

    # ── events ────────────────────────────────────────────────────────────────
    op.create_table(
        "events",
        sa.Column("id",               sa.Integer(),     nullable=False, autoincrement=True),
        sa.Column("title",            sa.String(255),   nullable=False),
        sa.Column("description",      sa.Text(),        nullable=False),
        sa.Column("event_date",       sa.DateTime(),    nullable=False),
        sa.Column("location",         sa.String(255),   nullable=False),
        sa.Column("organizer_name",   sa.String(255),   nullable=False),
        sa.Column("organizer_email",  sa.String(255),   nullable=False),
        sa.Column("image_url",        sa.String(1000),  nullable=True),
        sa.Column(
            "status",
            sa.Enum("pending", "approved", "rejected", name="eventstatus"),
            nullable=False,
            server_default="pending",
        ),
        sa.Column("rejection_reason", sa.Text(),        nullable=True),
        sa.Column("category_id",      sa.Integer(),     nullable=False),
        sa.Column("reviewed_by",      sa.Integer(),     nullable=True),
        sa.Column("submitted_at",     sa.DateTime(),    server_default=sa.func.now(), nullable=False),
        sa.Column("reviewed_at",      sa.DateTime(),    nullable=True),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["reviewed_by"], ["admins.id"],     ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )

    # Indexes for common query patterns
    op.create_index("idx_events_status",          "events", ["status"])
    op.create_index("idx_events_category",        "events", ["category_id"])
    op.create_index("idx_events_submitted_at",    "events", ["submitted_at"])
    op.create_index("idx_events_status_date",     "events", ["status", "event_date"])
    op.create_index("idx_events_location_status", "events", ["location", "status"])


def downgrade() -> None:
    op.drop_index("idx_events_location_status", table_name="events")
    op.drop_index("idx_events_status_date",     table_name="events")
    op.drop_index("idx_events_submitted_at",    table_name="events")
    op.drop_index("idx_events_category",        table_name="events")
    op.drop_index("idx_events_status",          table_name="events")
    op.drop_table("events")
    op.drop_index("ix_categories_slug", table_name="categories")
    op.drop_table("categories")
    op.drop_index("ix_admins_email", table_name="admins")
    op.drop_table("admins")
    op.execute("DROP TYPE IF EXISTS eventstatus")
