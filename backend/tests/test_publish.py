import itertools

import pytest

_n = itertools.count(1)

PROFILE = {
    "version": 1,
    "personal": {
        "fullName": "Alex Morgan",
        "email": "alex@example.com",
        "phone": "07000 000000",
        "location": "Portsmouth, UK",
        "linkedin": "linkedin.com/in/alex",
        "github": "github.com/alex",
    },
    "summary": {"tech": "I build web apps.", "support": "I fix things.", "general": "I am friendly."},
    "skills": ["React", "SQL"],
    "education": [{"id": "e1", "institution": "Uni", "degree": "BSc", "period": "2025"}],
    "projects": [
        {
            "id": "p1",
            "name": "Planner",
            "stack": "React",
            "bullets": [{"id": "b1", "text": "Built a planner.", "tags": ["react"]}],
        },
        {
            "id": "p2",
            "name": "Unfinished",
            "stack": "[edit: stack]",
            "bullets": [{"id": "b2", "text": "[edit: what it does]", "tags": []}],
        },
    ],
    "certificates": ["Office"],
}


@pytest.fixture()
def slug():
    return f"alex-{next(_n)}-test"


@pytest.fixture()
def with_profile(client, user):
    client.put("/api/documents/profile", json={"data": PROFILE}, headers=user)
    return user


def publish(client, headers, slug, **settings):
    return client.put("/api/publish", json={"slug": slug, "published": True, "settings": settings}, headers=headers)


def test_unpublished_and_unknown_look_the_same(client, with_profile, slug):
    assert client.get(f"/api/public/{slug}").status_code == 404  # unknown
    client.put("/api/publish", json={"slug": slug, "published": False, "settings": {}}, headers=with_profile)
    assert client.get(f"/api/public/{slug}").status_code == 404  # exists but unpublished


def test_publish_view_needs_no_login_and_is_private_by_default(client, with_profile, slug):
    assert publish(client, with_profile, slug).status_code == 200
    r = client.get(f"/api/public/{slug}")  # no auth header
    assert r.status_code == 200
    page = r.json()
    assert page["name"] == "Alex Morgan" and page["summary"] == "I build web apps."
    assert page["email"] == "" and page["phone"] == ""  # contact details stay off until chosen
    assert page["location"] == "Portsmouth, UK" and page["github"] == "github.com/alex"
    assert page["indexable"] is False
    assert r.headers["cache-control"] == "no-cache"  # privacy changes must show up immediately
    raw = r.text
    assert "alex@example.com" not in raw and "07000" not in raw
    assert '"tags"' not in raw and '"id"' not in raw  # internal fields never leave the server


def test_owner_choices_are_respected(client, with_profile, slug):
    publish(
        client,
        with_profile,
        slug,
        show_email=True,
        show_location=False,
        summary_mode="support",
        sections={"skills": False, "projects": True},
    )
    page = client.get(f"/api/public/{slug}").json()
    assert page["email"] == "alex@example.com" and page["location"] == ""
    assert page["summary"] == "I fix things."
    assert page["skills"] == [] and page["projects"][0]["name"] == "Planner"
    assert page["education"] != [] and page["certificates"] == ["Office"]  # sections default to on


def test_unfinished_text_is_never_published(client, with_profile, slug):
    publish(client, with_profile, slug)
    page = client.get(f"/api/public/{slug}").json()
    assert [p["name"] for p in page["projects"]] == ["Planner"]  # "Unfinished" is hidden
    assert "[edit" not in str(page)


def test_page_follows_profile_edits(client, with_profile, slug):
    publish(client, with_profile, slug)
    changed = {**PROFILE, "personal": {**PROFILE["personal"], "fullName": "Alex Changed"}}
    client.put("/api/documents/profile", json={"data": changed}, headers=with_profile)
    assert client.get(f"/api/public/{slug}").json()["name"] == "Alex Changed"


def test_slug_rules(client, with_profile):
    for bad in ["ab", "has space", "UPPER_case", "-start", "end-", "a--b", "x" * 41, "emoji😀", "../etc"]:
        assert publish(client, with_profile, bad).status_code == 422, bad
    assert publish(client, with_profile, "admin").status_code == 422  # reserved
    assert publish(client, with_profile, "  Mixed-Case-OK  ").json()["slug"] == "mixed-case-ok"


def test_names_cannot_be_stolen(client, with_profile, slug):
    publish(client, with_profile, slug)
    other = client.post(
        "/api/auth/register", json={"email": f"o{next(_n)}@example.com", "password": "correct-horse-1"}
    ).json()
    h2 = {"Authorization": f"Bearer {other['access_token']}"}
    client.put("/api/documents/profile", json={"data": PROFILE}, headers=h2)
    assert publish(client, h2, slug).status_code == 409
    # the owner can keep re-saving their own name
    assert publish(client, with_profile, slug).status_code == 200


def test_needs_login_and_a_profile(client, user, slug):
    assert client.put("/api/publish", json={"slug": slug, "published": True, "settings": {}}).status_code == 401
    assert client.get("/api/publish").status_code == 401
    assert publish(client, user, slug).status_code == 422  # no profile saved yet


def test_settings_are_sanitised(client, with_profile, slug):
    r = publish(client, with_profile, slug, show_email="yes", summary_mode="<script>", sections="nope", evil=True)
    s = r.json()["settings"]
    assert s["show_email"] is True and s["summary_mode"] == "tech"
    assert "evil" not in s and s["sections"] == {
        "skills": True,
        "projects": True,
        "education": True,
        "certificates": True,
    }


def test_malformed_profile_does_not_crash_the_public_page(client, with_profile, slug):
    publish(client, with_profile, slug)
    weird = {
        "version": 1,
        "personal": "nope",
        "summary": [],
        "skills": [1, None, "ok"],
        "projects": [{"name": 5}, "x"],
        "education": {},
    }
    client.put("/api/documents/profile", json={"data": weird}, headers=with_profile)
    r = client.get(f"/api/public/{slug}")
    assert r.status_code == 200 and r.json()["skills"] == ["ok"]


def test_get_my_settings(client, with_profile, slug):
    assert client.get("/api/publish", headers=with_profile).json()["slug"] is None
    publish(client, with_profile, slug, show_email=True)
    mine = client.get("/api/publish", headers=with_profile).json()
    assert mine["slug"] == slug and mine["published"] is True and mine["settings"]["show_email"] is True
