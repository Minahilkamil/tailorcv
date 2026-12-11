from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from .. import ai
from ..db import get_db
from ..models import User
from ..security import get_current_user

router = APIRouter(prefix="/api/ai", tags=["ai"])


class KeywordsIn(BaseModel):
    jd_text: str

    @field_validator("jd_text")
    @classmethod
    def _not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Paste a job description first.")
        return v


@router.get("/status")
def ai_status(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict[str, Any]:
    return ai.status(db, user)


@router.post("/keywords")
def keywords(body: KeywordsIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict[str, Any]:
    try:
        return ai.extract_keywords(db, user, body.jd_text)
    except ai.AiError as e:
        raise HTTPException(e.status_code, e.message) from None
