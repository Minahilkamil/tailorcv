PROFILE = {
    "version": 1,
    "personal": {"fullName": "Test"},
    "summary": {},
    "skills": [],
    "education": [],
    "projects": [],
    "certificates": [],
}


def test_register_login_me(client):
    r = client.post("/api/auth/register", json={"email": "A@Example.com ", "password": "correct-horse-1"})
    assert r.status_code == 201
    assert r.json()["email"] == "a@example.com"  # trimmed and lower-cased

    login = client.post("/api/auth/login", json={"email": "a@example.com", "password": "correct-horse-1"})
    assert login.status_code == 200
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"})
    assert me.json() == {"email": "a@example.com"}


def test_duplicate_email_rejected(client):
    body = {"email": "dup@example.com", "password": "correct-horse-1"}
    assert client.post("/api/auth/register", json=body).status_code == 201
    assert client.post("/api/auth/register", json=body).status_code == 409


def test_wrong_password_and_unknown_user_look_the_same(client):
    client.post("/api/auth/register", json={"email": "b@example.com", "password": "correct-horse-1"})
    wrong = client.post("/api/auth/login", json={"email": "b@example.com", "password": "nope-nope-nope"})
    unknown = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "nope-nope-nope"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_weak_or_bad_input_rejected(client):
    assert client.post("/api/auth/register", json={"email": "c@example.com", "password": "short"}).status_code == 422
    assert (
        client.post("/api/auth/register", json={"email": "not-an-email", "password": "correct-horse-1"}).status_code
        == 422
    )
    assert client.post("/api/auth/register", json={"email": "d@example.com", "password": "x" * 80}).status_code == 422


def test_documents_need_login(client):
    assert client.get("/api/documents/profile").status_code == 401
    assert client.put("/api/documents/profile", json={"data": PROFILE}).status_code == 401
    assert client.get("/api/documents/profile", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_profile_roundtrip_and_delete(client, user):
    assert client.get("/api/documents/profile", headers=user).json() == {"data": None}
    assert client.put("/api/documents/profile", json={"data": PROFILE}, headers=user).status_code == 200
    assert client.get("/api/documents/profile", headers=user).json() == {"data": PROFILE}
    PROFILE2 = {**PROFILE, "personal": {"fullName": "Changed"}}
    client.put("/api/documents/profile", json={"data": PROFILE2}, headers=user)  # update, not duplicate
    assert client.get("/api/documents/profile", headers=user).json()["data"]["personal"]["fullName"] == "Changed"
    assert client.delete("/api/documents/profile", headers=user).status_code == 200
    assert client.get("/api/documents/profile", headers=user).json() == {"data": None}


def test_lists_and_wrong_shapes(client, user):
    assert client.put("/api/documents/applications", json={"data": [{"id": "1"}]}, headers=user).status_code == 200
    assert client.get("/api/documents/applications", headers=user).json() == {"data": [{"id": "1"}]}
    assert client.put("/api/documents/applications", json={"data": {"not": "a list"}}, headers=user).status_code == 422
    assert client.put("/api/documents/profile", json={"data": [1, 2]}, headers=user).status_code == 422
    assert client.put("/api/documents/secrets", json={"data": []}, headers=user).status_code == 422  # unknown kind


def test_users_cannot_see_each_others_data(client, user):
    client.put("/api/documents/profile", json={"data": PROFILE}, headers=user)
    other = client.post("/api/auth/register", json={"email": "other@example.com", "password": "correct-horse-1"}).json()
    other_headers = {"Authorization": f"Bearer {other['access_token']}"}
    assert client.get("/api/documents/profile", headers=other_headers).json() == {"data": None}
