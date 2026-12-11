import json

import httpx
import pytest

from app import ai
from app.config import settings

JD = "Junior Developer. Essential: React, SQL. Desirable: Docker. Good teamwork needed."


def gemini_reply(payload_obj, status=200):
    body = {"candidates": [{"content": {"parts": [{"text": json.dumps(payload_obj)}]}}]}
    return httpx.Response(status, json=body)


GOOD = {
    "keywords": [
        {"name": "React", "importance": "must", "soft": False},
        {"name": "SQL", "importance": "must", "soft": False},
        {"name": "Docker", "importance": "nice", "soft": False},
        {"name": "Teamwork", "importance": "must", "soft": True},
    ],
    "role_type": "tech",
}


@pytest.fixture()
def configured(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key-123")
    monkeypatch.setattr(settings, "gemini_model", "some-model")
    monkeypatch.setattr(settings, "ai_daily_limit", 20)


@pytest.fixture()
def fake_google(monkeypatch, configured):
    calls = []

    def fake_post(url, headers, payload):
        calls.append((url, headers, payload))
        return gemini_reply(GOOD)

    monkeypatch.setattr(ai, "_post", fake_post)
    return calls


def ask(client, headers, jd=JD):
    return client.post("/api/ai/keywords", json={"jd_text": jd}, headers=headers)


def test_needs_login(client):
    assert client.post("/api/ai/keywords", json={"jd_text": JD}).status_code == 401
    assert client.get("/api/ai/status").status_code == 401


def test_status_and_not_configured(client, user, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")
    assert client.get("/api/ai/status", headers=user).json()["enabled"] is False
    r = ask(client, user)
    assert r.status_code == 503


def test_success_and_request_contents(client, user, fake_google):
    r = ask(client, user)
    assert r.status_code == 200
    body = r.json()
    assert body["cached"] is False and body["role_type"] == "tech"
    assert [k["name"] for k in body["keywords"]] == ["React", "SQL", "Docker", "Teamwork"]
    assert body["keywords"][3]["soft"] is True

    url, headers, payload = fake_google[0]
    assert "some-model:generateContent" in url
    assert headers["x-goog-api-key"] == "test-key-123"  # key goes in a header, never the URL
    assert "test-key-123" not in url
    assert JD in payload["contents"][0]["parts"][0]["text"]
    assert "untrusted" in payload["systemInstruction"]["parts"][0]["text"]
    assert payload["generationConfig"]["responseMimeType"] == "application/json"


def test_only_the_job_ad_is_sent(client, user, fake_google):
    # The profile is stored for this user, but must never appear in the AI request.
    profile = {
        "version": 1,
        "personal": {"fullName": "Secret Person", "email": "secret@example.com"},
        "summary": {},
        "skills": [],
        "education": [],
        "projects": [],
        "certificates": [],
    }
    client.put("/api/documents/profile", json={"data": profile}, headers=user)
    ask(client, user, "privacy case " + JD)
    sent = json.dumps(fake_google[0][2])
    assert "Secret Person" not in sent and "secret@example.com" not in sent


def test_cache_costs_no_quota(client, user, fake_google):
    # The cache is shared across tests (same database), so this test uses its own advert text.
    ad = "cache case " + JD
    ask(client, user, ad)
    second = ask(client, user, ad)
    assert second.json()["cached"] is True
    assert len(fake_google) == 1  # Google was called only once
    assert client.get("/api/ai/status", headers=user).json()["used_today"] == 1


def test_daily_limit(client, user, fake_google, monkeypatch):
    monkeypatch.setattr(settings, "ai_daily_limit", 1)
    assert ask(client, user, "first unique advert " + JD).status_code == 200
    r = ask(client, user, "second unique advert " + JD)
    assert r.status_code == 429 and "built-in analyzer" in r.json()["detail"]


def test_google_errors_are_friendly_and_do_not_leak_the_key(client, user, configured, monkeypatch):
    monkeypatch.setattr(ai, "_post", lambda *a: httpx.Response(429, json={"error": "quota"}))
    r = ask(client, user, "limit case " + JD)
    assert r.status_code == 429

    monkeypatch.setattr(ai, "_post", lambda *a: httpx.Response(403, json={"error": "bad key test-key-123"}))
    r = ask(client, user, "forbidden case " + JD)
    assert r.status_code == 502 and "test-key-123" not in r.text

    def boom(*a):
        raise httpx.ConnectError("down")

    monkeypatch.setattr(ai, "_post", boom)
    assert ask(client, user, "network case " + JD).status_code == 502
    # failed calls must not use up the user's quota
    assert client.get("/api/ai/status", headers=user).json()["used_today"] == 0


def test_bad_or_hostile_model_output_is_cleaned(client, user, configured, monkeypatch):
    hostile = {
        "keywords": [
            {"name": "React", "importance": "must", "soft": False},
            {"name": "react", "importance": "nice", "soft": False},  # duplicate
            {"name": "x" * 200, "importance": "must", "soft": False},  # too long
            {"name": "Line\nBreak  Skill", "importance": "nice", "soft": False},
            {"name": "Odd", "importance": "maybe", "soft": False},  # invalid importance
            "not an object",
        ]
        + [{"name": f"Skill{i}", "importance": "nice", "soft": False} for i in range(40)],
        "role_type": "hacker",
    }
    monkeypatch.setattr(ai, "_post", lambda *a: gemini_reply(hostile))
    body = ask(client, user, "hostile case " + JD).json()
    names = [k["name"] for k in body["keywords"]]
    assert names[0] == "React" and "Line Break Skill" in names
    assert len(names) == 25 and len(set(n.lower() for n in names)) == 25
    assert all(len(n) <= 60 for n in names)
    assert body["role_type"] == "general"  # unknown role falls back


def test_unreadable_output(client, user, configured, monkeypatch):
    monkeypatch.setattr(
        ai,
        "_post",
        lambda *a: httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "not json"}]}}]}),
    )
    assert ask(client, user, "garbage case " + JD).status_code == 502
    monkeypatch.setattr(ai, "_post", lambda *a: httpx.Response(200, json={"candidates": []}))
    assert ask(client, user, "empty case " + JD).status_code == 502


def test_input_limits(client, user, configured):
    assert ask(client, user, "   ").status_code == 422
    assert ask(client, user, "a" * (ai.MAX_JD_CHARS + 1)).status_code == 413
