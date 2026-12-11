from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Document, PublicProfile, User
from ..public import DEFAULT_SETTINGS, RESERVED_SLUGS, SLUG_RE, build_public_view, clean_settings
from ..security import get_current_user

router = APIRouter(prefix="/api", tags=["publish"])


class PublishIn(BaseModel):
    slug: str
    published: bool
    settings: dict[str, Any] = {}


def _mine(db: Session, user: User) -> PublicProfile | None:
    return db.scalar(select(PublicProfile).where(PublicProfile.user_id == user.id))


@router.get("/publish")
def get_publish(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict[str, Any]:
    row = _mine(db, user)
    if row is None:
        return {"slug": None, "published": False, "settings": DEFAULT_SETTINGS}
    return {"slug": row.slug, "published": row.published, "settings": clean_settings(row.settings)}


@router.put("/publish")
def put_publish(
    body: PublishIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    slug = body.slug.strip().lower()
    if not SLUG_RE.match(slug) or "--" in slug:
        raise HTTPException(422, "Use 3 to 40 letters, numbers or single hyphens.")
    if slug in RESERVED_SLUGS:
        raise HTTPException(422, "That link name is reserved. Please pick another.")
    if (
        body.published
        and db.scalar(select(Document.id).where(Document.user_id == user.id, Document.kind == "profile")) is None
    ):
        raise HTTPException(422, "Create your profile first.")

    taken = db.scalar(select(PublicProfile).where(PublicProfile.slug == slug, PublicProfile.user_id != user.id))
    if taken:
        raise HTTPException(409, "That link name is taken. Please pick another.")

    settings = clean_settings(body.settings)
    row = _mine(db, user)
    if row:
        row.slug, row.published, row.settings = slug, body.published, settings
    else:
        db.add(PublicProfile(user_id=user.id, slug=slug, published=body.published, settings=settings))
    try:
        db.commit()
    except IntegrityError:  # two people claimed the same name at the same moment
        db.rollback()
        raise HTTPException(409, "That link name is taken. Please pick another.") from None
    return {"slug": slug, "published": body.published, "settings": settings}


@router.get("/public/{slug}")
def get_public(slug: str, response: Response, db: Session = Depends(get_db)) -> dict[str, Any]:
    """No login needed. Unpublished and unknown pages look exactly the same (404)."""
    row = db.scalar(select(PublicProfile).where(PublicProfile.slug == slug.lower()))
    if row is None or not row.published:
        raise HTTPException(404, "This page is not available.")
    doc = db.scalar(select(Document).where(Document.user_id == row.user_id, Document.kind == "profile"))
    if doc is None:
        raise HTTPException(404, "This page is not available.")
    response.headers["Cache-Control"] = "no-cache"  # always fresh: edits and privacy changes show at once
    return build_public_view(doc.data, clean_settings(row.settings))
