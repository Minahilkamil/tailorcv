"""Tests for password reset (forgot/reset)."""

from datetime import timedelta

from fastapi.testclient import TestClient

from app.db import SessionLocal
from app.models import PasswordResetToken, User
from app.routers.auth import _hash_token, _utcnow
from app.throttle import forgot_password_limiter


def _clear_rate_limits():
    forgot_password_limiter._hits.clear()


def _set_token_hash(email: str, token: str, **overrides) -> None:
    """Set a known token hash on the most recent reset row for this user (for test assertions)."""
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).one()
        row = (
            db.query(PasswordResetToken)
            .filter(PasswordResetToken.user_id == user.id)
            .order_by(PasswordResetToken.id.desc())
            .first()
        )
        assert row is not None
        row.token_hash = _hash_token(token)
        for key, value in overrides.items():
            setattr(row, key, value)
        db.commit()
    finally:
        db.close()


def test_forgot_password_returns_same_message_for_known_and_unknown(client: TestClient):
    _clear_rate_limits()
    client.post("/api/auth/register", json={"email": "known@example.com", "password": "correct-horse-1"})
    known = client.post("/api/auth/forgot-password", json={"email": "known@example.com"})
    unknown = client.post("/api/auth/forgot-password", json={"email": "nobody@example.com"})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()


def test_reset_password_full_flow(client: TestClient):
    _clear_rate_limits()
    client.post("/api/auth/register", json={"email": "flow@example.com", "password": "correct-horse-1"})
    client.post("/api/auth/forgot-password", json={"email": "flow@example.com"})
    _set_token_hash("flow@example.com", "test-token")

    r = client.post("/api/auth/reset-password", json={"token": "test-token", "new_password": "new-horse-2"})
    assert r.status_code == 200

    login = client.post("/api/auth/login", json={"email": "flow@example.com", "password": "new-horse-2"})
    assert login.status_code == 200
    old = client.post("/api/auth/login", json={"email": "flow@example.com", "password": "correct-horse-1"})
    assert old.status_code == 401


def test_reset_password_rejects_garbage_token(client: TestClient):
    r = client.post("/api/auth/reset-password", json={"token": "not-a-token", "new_password": "new-horse-2"})
    assert r.status_code == 400


def test_reset_password_rejects_used_token(client: TestClient):
    _clear_rate_limits()
    client.post("/api/auth/register", json={"email": "used@example.com", "password": "correct-horse-1"})
    client.post("/api/auth/forgot-password", json={"email": "used@example.com"})
    _set_token_hash("used@example.com", "used-token", used_at=_utcnow())

    r = client.post("/api/auth/reset-password", json={"token": "used-token", "new_password": "new-horse-2"})
    assert r.status_code == 400


def test_reset_password_rejects_expired_token(client: TestClient):
    _clear_rate_limits()
    client.post("/api/auth/register", json={"email": "exp@example.com", "password": "correct-horse-1"})
    client.post("/api/auth/forgot-password", json={"email": "exp@example.com"})
    _set_token_hash("exp@example.com", "expired-token", expires_at=_utcnow() - timedelta(minutes=1))

    r = client.post("/api/auth/reset-password", json={"token": "expired-token", "new_password": "new-horse-2"})
    assert r.status_code == 400


def test_reset_password_invalidates_other_tokens(client: TestClient):
    _clear_rate_limits()
    client.post("/api/auth/register", json={"email": "multi@example.com", "password": "correct-horse-1"})
    for _ in range(3):
        client.post("/api/auth/forgot-password", json={"email": "multi@example.com"})

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == "multi@example.com").one()
        rows = db.query(PasswordResetToken).filter(PasswordResetToken.user_id == user.id).all()
        assert len(rows) == 3
        rows[0].token_hash = _hash_token("first")
        db.commit()
    finally:
        db.close()

    r = client.post("/api/auth/reset-password", json={"token": "first", "new_password": "new-horse-2"})
    assert r.status_code == 200

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == "multi@example.com").one()
        rows = db.query(PasswordResetToken).filter(PasswordResetToken.user_id == user.id).all()
        assert all(row.used_at is not None for row in rows)
    finally:
        db.close()


def test_reset_password_rejects_weak_password(client: TestClient):
    _clear_rate_limits()
    client.post("/api/auth/register", json={"email": "weak@example.com", "password": "correct-horse-1"})
    client.post("/api/auth/forgot-password", json={"email": "weak@example.com"})
    _set_token_hash("weak@example.com", "weakpw-token")

    r = client.post("/api/auth/reset-password", json={"token": "weakpw-token", "new_password": "short"})
    assert r.status_code == 422


def test_forgot_password_rate_limit(client: TestClient):
    _clear_rate_limits()
    for i in range(5):
        r = client.post("/api/auth/forgot-password", json={"email": "rate@example.com"})
        assert r.status_code == 200, f"request {i + 1} should pass"
    sixth = client.post("/api/auth/forgot-password", json={"email": "rate@example.com"})
    assert sixth.status_code == 429
