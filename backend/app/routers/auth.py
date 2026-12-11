import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..emailer import send_reset_email
from ..models import AiUsage, Document, PasswordResetToken, PublicProfile, User
from ..schemas import (
    ChangePasswordIn,
    DeleteAccountIn,
    ForgotPasswordIn,
    LoginIn,
    MeOut,
    MessageOut,
    RegisterIn,
    ResetPasswordIn,
    TokenOut,
)
from ..security import DUMMY_HASH, create_access_token, get_current_user, hash_password, verify_password
from ..throttle import account_limiter, forgot_password_limiter, login_throttle

router = APIRouter(prefix="/api/auth", tags=["auth"])

RESET_TOKEN_MINUTES = 30


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _utcnow() -> datetime:
    """Naive UTC datetime. SQLite stores datetimes without tzinfo, so comparisons must be naive."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(body: RegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    if not settings.allow_registration:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Sign-ups are closed on this server.")
    if db.scalar(select(User).where(User.email == body.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists.")
    user = User(email=body.email, password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    return TokenOut(access_token=create_access_token(user.id), email=user.email)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)) -> TokenOut:
    wait = login_throttle.blocked_for(body.email)
    if wait:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"Too many wrong attempts. Try again in {max(1, wait // 60)} minute(s).",
            headers={"Retry-After": str(wait)},
        )
    user = db.scalar(select(User).where(User.email == body.email))
    ok = verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if not user or not ok:
        login_throttle.record_failure(body.email)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password.")
    login_throttle.reset(body.email)
    return TokenOut(access_token=create_access_token(user.id), email=user.email)


@router.get("/me", response_model=MeOut)
def me(user: User = Depends(get_current_user)) -> MeOut:
    return MeOut(email=user.email)


@router.post("/forgot-password", response_model=MessageOut)
def forgot_password(body: ForgotPasswordIn, request: Request, db: Session = Depends(get_db)) -> MessageOut:
    """Always returns the same 200 response so an attacker cannot tell which emails are registered."""
    ip = request.client.host if request.client else "unknown"
    key = f"{body.email}|{ip}"
    if not forgot_password_limiter.is_allowed(key):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many requests. Try again later.")

    user = db.scalar(select(User).where(User.email == body.email))
    if user:
        token = secrets.token_urlsafe(32)
        token_row = PasswordResetToken(
            user_id=user.id,
            token_hash=_hash_token(token),
            expires_at=_utcnow() + timedelta(minutes=RESET_TOKEN_MINUTES),
        )
        db.add(token_row)
        db.commit()
        send_reset_email(user.email, token)

    return MessageOut(message="If that email is registered, a reset link has been sent.")


@router.post("/reset-password", response_model=MessageOut)
def reset_password(body: ResetPasswordIn, db: Session = Depends(get_db)) -> MessageOut:
    token_hash = _hash_token(body.token)
    token_row = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash))
    if token_row is None or token_row.used_at is not None or token_row.expires_at < _utcnow():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reset link is invalid or has expired.")

    user = db.get(User, token_row.user_id)
    if user is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reset link is invalid or has expired.")

    user.password_hash = hash_password(body.new_password)
    token_row.used_at = _utcnow()
    # Invalidate any other unused tokens for this user.
    now = _utcnow()
    db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.id != token_row.id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    db.commit()
    return MessageOut(message="Your password has been reset. You can now sign in.")


def _too_many_wrong_attempts(email: str) -> None:
    """Raise 429 when this account has had too many wrong-password tries, like login does."""
    wait = login_throttle.blocked_for(email)
    if wait:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"Too many wrong attempts. Try again in {max(1, wait // 60)} minute(s).",
            headers={"Retry-After": str(wait)},
        )


@router.post("/change-password", response_model=MessageOut)
def change_password(
    body: ChangePasswordIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> MessageOut:
    if not account_limiter.is_allowed(f"change-password|{user.id}"):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many requests. Try again later.")
    _too_many_wrong_attempts(user.email)
    if not verify_password(body.current_password, user.password_hash):
        login_throttle.record_failure(user.email)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your current password is incorrect.")
    login_throttle.reset(user.email)
    user.password_hash = hash_password(body.new_password)
    db.commit()
    return MessageOut(message="Password updated.")


@router.delete("/account", response_model=MessageOut)
def delete_account(
    body: DeleteAccountIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> MessageOut:
    if not account_limiter.is_allowed(f"delete-account|{user.id}"):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many requests. Try again later.")
    _too_many_wrong_attempts(user.email)
    confirmed = body.password.strip().upper() == "DELETE" or verify_password(body.password, user.password_hash)
    if not confirmed:
        login_throttle.record_failure(user.email)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That password is not correct.")
    login_throttle.reset(user.email)

    # Delete everything this account owns. SQLite does not enforce ON DELETE CASCADE by default,
    # so the child rows are removed explicitly here (this also works on Neon/Postgres).
    for model in (Document, AiUsage, PasswordResetToken, PublicProfile):
        db.execute(delete(model).where(model.user_id == user.id))
    db.delete(user)
    db.commit()
    return MessageOut(message="Your account has been deleted.")
