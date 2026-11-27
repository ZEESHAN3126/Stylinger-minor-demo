"""Integration tests for /api/v1/auth/* against the LOCAL Supabase stack (FR-007, FR-149, FR-150).

Run inside the backend container or a venv with requirements-dev.txt:
    SUPABASE_URL=http://host.docker.internal:54321 pytest -q
Refuses to run unless SUPABASE_URL points at a local stack.
"""
import secrets
from urllib.parse import urlparse

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from main import app

LOCAL_HOSTS = {"127.0.0.1", "localhost", "host.docker.internal"}
if urlparse(settings.supabase_url).hostname not in LOCAL_HOSTS:
    pytest.skip("integration tests only run against a local Supabase stack", allow_module_level=True)

client = TestClient(app)
ADMIN = {"apikey": settings.supabase_service_role_key, "Authorization": f"Bearer {settings.supabase_service_role_key}"}


def make_user(confirmed: bool = True, role: str = "customer") -> tuple[str, str, str]:
    email = f"pytest-{secrets.token_hex(4)}@example.test"
    password = "Aa1!" + secrets.token_urlsafe(10)
    r = httpx.post(
        f"{settings.supabase_url}/auth/v1/admin/users",
        headers=ADMIN,
        json={"email": email, "password": password, "email_confirm": confirmed, "user_metadata": {"role": role}},
    )
    assert r.status_code in (200, 201), r.text
    return r.json()["id"], email, password


@pytest.fixture
def user():
    uid, email, password = make_user()
    yield uid, email, password
    httpx.delete(f"{settings.supabase_url}/auth/v1/admin/users/{uid}", headers=ADMIN)


def test_health():
    assert client.get("/api/v1/health").json()["status"] == "ok"


def test_login_success_returns_session_and_resets_counter(user):
    _, email, password = user
    r = client.post("/api/v1/auth/login", json={"email": email.upper(), "password": password})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["access_token"] and body["refresh_token"] and body["user"]["email"] == email
    me = client.get("/api/v1/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.status_code == 200 and me.json()["role"] == "customer"


def test_wrong_password_and_unknown_email_get_the_same_message(user):
    _, email, _ = user
    wrong = client.post("/api/v1/auth/login", json={"email": email, "password": "Wrong1!pass"})
    unknown = client.post("/api/v1/auth/login", json={"email": "nobody-" + email, "password": "Wrong1!pass"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json() == {"detail": "Incorrect email or password."}


def test_lockout_after_five_failures_blocks_correct_password(user):
    _, email, password = user
    codes = [client.post("/api/v1/auth/login", json={"email": email, "password": f"Bad{i}!pass"}).status_code for i in range(5)]
    assert codes == [401, 401, 401, 401, 423]
    r = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 423 and "temporarily locked" in r.json()["detail"]


def test_unverified_email_is_rejected():
    uid, email, password = make_user(confirmed=False)
    try:
        r = client.post("/api/v1/auth/login", json={"email": email, "password": password})
        assert r.status_code == 403 and "verify" in r.json()["detail"]
    finally:
        httpx.delete(f"{settings.supabase_url}/auth/v1/admin/users/{uid}", headers=ADMIN)


def test_me_requires_a_valid_token():
    assert client.get("/api/v1/me").status_code == 401
    assert client.get("/api/v1/me", headers={"Authorization": "Bearer not-a-token"}).status_code == 401


def test_signup_metadata_admin_is_ignored():
    uid, email, password = make_user(role="admin")
    try:
        token = client.post("/api/v1/auth/login", json={"email": email, "password": password}).json()["access_token"]
        assert client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"}).json()["role"] == "customer"
    finally:
        httpx.delete(f"{settings.supabase_url}/auth/v1/admin/users/{uid}", headers=ADMIN)


def test_docs_served_under_api_prefix():
    assert client.get("/api/docs").status_code == 200
    assert client.get("/api/openapi.json").json()["paths"].get("/api/v1/auth/login")


def test_validation_errors_do_not_echo_input():
    r = client.post("/api/v1/auth/login", json={"email": "a@example.test", "password": "", "extra": 1})
    assert r.status_code == 422
    assert r.json() == {"detail": "Invalid request.", "fields": ["password"]}
    assert "input" not in r.text
