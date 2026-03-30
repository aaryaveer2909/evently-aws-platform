from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.category import Category
from app.models.event import Event
from app.schemas.category import CategoryOut

router = APIRouter(prefix="/categories", tags=["Reference Data"])


@router.get("", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    categories = db.scalars(select(Category).order_by(Category.name)).all()
    return list(categories)


@router.get("/locations", response_model=list[str])
def list_locations(db: Session = Depends(get_db)):
    """Return distinct locations from approved events for the public filter dropdown.
    Filters to approved-only so pending/rejected event locations don't pollute the list.
    """
    from app.models.event import EventStatus
    rows = db.execute(
        select(Event.location)
        .where(Event.status == EventStatus.approved)
        .distinct()
        .order_by(Event.location)
    ).scalars().all()
    return list(rows)
