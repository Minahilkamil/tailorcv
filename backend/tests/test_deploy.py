from sqlalchemy import create_engine

from app.config import normalize_database_url, settings
from app.throttle import LoginThrottle


def test_database_url_normalisation():
    assert normalize_database_url("postgres://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert (
        normalize_database_url("postgresql://u:p@h/db?sslmode=require")
        == "postgresql+psycopg://u:p@h/db?sslmode=require"
    )
    assert normalize_database_url("postgresql+psycopg://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert normalize_database_url("sqlite:///./x.db") == "sqlite:///./x.db"


def test_postgres_driver_is_installed():
    # Builds the engine (does not connect). Fails if the psycopg driver is missing from requirements.
    create_engine(normalize_database_url("postgres://u:p@localhost/db"))


def test_throttle_blocks_then_expires():
    now = [0.0]
    t = LoginThrottle(max_failures=3, window_seconds=100, clock=lambda: now[0])
    for _ in range(3):
        assert t.blocked_for("a@x.com") == 0
        t.record_failure("a@x.com")
    assert t.blocked_for("a@x.com") > 0
    assert t.blocked_for("b@x.com") == 0  # other emails are unaffected
    now[0] = 101
    assert t.blocked_for("a@x.com") == 0  # window passed
    assert "a@x.com" not in t._fails


def test_login_is_blocked_after_repeated_failures(client):
    client.post("/api/auth/register", json={"email": "t@example.com", "password": "correct-horse-1"})
    for _ in range(5):
        assert (
            client.post("/api/auth/login", json={"email": "t@example.com", "password": "wrong-wrong-1"}).status_code
            == 401
        )
    blocked = client.post("/api/auth/login", json={"email": "t@example.com", "password": "correct-horse-1"})
    assert blocked.status_code == 429 and "Retry-After" in blocked.headers  # even the right password is refused


def test_success_resets_the_counter(client):
    client.post("/api/auth/register", json={"email": "r@example.com", "password": "correct-horse-1"})
    for _ in range(4):
        client.post("/api/auth/login", json={"email": "r@example.com", "password": "wrong-wrong-1"})
    assert (
        client.post("/api/auth/login", json={"email": "r@example.com", "password": "correct-horse-1"}).status_code
        == 200
    )
    for _ in range(4):  # a fresh allowance, not 4 + 4
        assert (
            client.post("/api/auth/login", json={"email": "r@example.com", "password": "wrong-wrong-1"}).status_code
            == 401
        )


def test_registration_can_be_closed(client, monkeypatch):
    monkeypatch.setattr(settings, "allow_registration", False)
    r = client.post("/api/auth/register", json={"email": "late@example.com", "password": "correct-horse-1"})
    assert r.status_code == 403
