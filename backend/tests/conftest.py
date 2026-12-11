import os
import tempfile

# Must be set before the app is imported, because settings are read at import time.
os.environ["SECRET_KEY"] = "test-secret-key-that-is-definitely-long-enough-123"
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    with TestClient(app) as c:  # "with" runs the startup code that creates the tables
        yield c


@pytest.fixture(autouse=True)
def _clear_login_throttle():
    from app.throttle import login_throttle

    login_throttle._fails.clear()
    yield


_counter = 0


@pytest.fixture()
def user(client):
    """Registers a fresh user and returns auth headers."""
    global _counter
    _counter += 1
    r = client.post("/api/auth/register", json={"email": f"user{_counter}@example.com", "password": "correct-horse-1"})
    assert r.status_code == 201
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
