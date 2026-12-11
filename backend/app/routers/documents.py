import json
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Document, User
from ..schemas import DocumentIn, DocumentOut
from ..security import get_current_user

router = APIRouter(prefix="/api/documents", tags=["documents"])

Kind = Literal["profile", "applications", "answers"]
MAX_BYTES = 2_000_000


def _validate_shape(kind: str, data: Any) -> None:
    """Cheap sanity check so a bug in the client cannot store the wrong kind of thing."""
    if kind == "profile":
        ok = isinstance(data, dict) and data.get("version") == 1
    else:
        ok = isinstance(data, list)
    if not ok:
        raise HTTPException(422, f"Invalid data for '{kind}'.")


def _find(db: Session, user: User, kind: str) -> Document | None:
    return db.scalar(select(Document).where(Document.user_id == user.id, Document.kind == kind))


@router.get("/{kind}", response_model=DocumentOut)
def read_document(kind: Kind, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DocumentOut:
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
