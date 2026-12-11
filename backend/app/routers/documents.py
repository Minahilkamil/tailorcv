import json
from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Document, User
from ..schemas import DocumentIn, DocumentOut
from ..security import get_current_user

router = APIRouter(prefix="/api/documents", tags=["documents"])

Kind = Literal["profile", "applications", "answers", "cvs"]
MAX_BYTES = 2_000_000


def _default_cv() -> dict[str, Any]:
    """A blank saved CV. Only the identity and dates are set here; the client fills in the tailoring."""
    now = datetime.now(timezone.utc).isoformat()
    return {"id": uuid4().hex, "name": "My CV", "createdAt": now, "updatedAt": now}


def _validate_shape(kind: str, data: Any) -> None:
    """Cheap sanity check so a bug in the client cannot store the wrong kind of thing."""
    if kind == "profile":
        ok = isinstance(data, dict) and data.get("version") == 1
    elif kind == "cvs":
        # A list of named CVs. An empty list is allowed but the read below always backs it with one.
        ok = isinstance(data, list) and all(
            isinstance(cv, dict) and isinstance(cv.get("name"), str) and cv["name"].strip() for cv in data
        )
    else:
        ok = isinstance(data, list)
    if not ok:
        raise HTTPException(422, f"Invalid data for '{kind}'.")


def _find(db: Session, user: User, kind: str) -> Document | None:
    return db.scalar(select(Document).where(Document.user_id == user.id, Document.kind == kind))


def _ensure_cvs(db: Session, user: User) -> list[Any]:
    """The safe-to-run-twice migration for one user: a user with no saved CV gets one blank "My CV".

    Called on read, so it covers users registered after the app has started, not just existing ones.
    """
    doc = _find(db, user, "cvs")
    if doc and isinstance(doc.data, list) and doc.data:
        return doc.data
    data = [_default_cv()]
    if doc:
        doc.data = data
    else:
        db.add(Document(user_id=user.id, kind="cvs", data=data))
    db.commit()
    return data


def migrate_default_cvs(db: Session) -> None:
    """Give every user one saved CV, once, at startup. Idempotent: users who already have one are skipped."""
    have = set(db.scalars(select(Document.user_id).where(Document.kind == "cvs")))
    for uid in db.scalars(select(User.id)):
        if uid not in have:
            db.add(Document(user_id=uid, kind="cvs", data=[_default_cv()]))
    db.commit()


@router.get("/{kind}", response_model=DocumentOut)
def read_document(kind: Kind, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DocumentOut:
    if kind == "cvs":
        return DocumentOut(data=_ensure_cvs(db, user))
    doc = _find(db, user, kind)
    return DocumentOut(data=doc.data if doc else None)


@router.put("/{kind}")
def write_document(
    kind: Kind, body: DocumentIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, bool]:
    _validate_shape(kind, body.data)
    if len(json.dumps(body.data)) > MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Too much data.")
    doc = _find(db, user, kind)
    if doc:
        doc.data = body.data
    else:
        db.add(Document(user_id=user.id, kind=kind, data=body.data))
    db.commit()
    return {"ok": True}


@router.delete("/{kind}")
def delete_document(
    kind: Kind, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, bool]:
    doc = _find(db, user, kind)
    if doc:
        db.delete(doc)
        db.commit()
    return {"ok": True}
