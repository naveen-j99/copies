"""US-002: the owner's credentials are stored securely and the app is single-user.

TC-015, TC-016, TC-018, TC-019, TC-021.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import User


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"owner-{uuid4().hex[:12]}@example.com"


def _body_has_no_password(body: object, pw: str) -> bool:
    """True when neither the plaintext password nor a `password` field appears anywhere."""
    if isinstance(body, dict):
        for key, value in body.items():
            if key.lower() in ("password", "passwordhash", "password_hash"):
                return False
            if not _body_has_no_password(value, pw):
                return False
        return True
    if isinstance(body, list):
        return all(_body_has_no_password(item, pw) for item in body)
    if isinstance(body, str):
        return pw not in body
    return True


def test_tc015_login_and_identity_responses_never_expose_the_password(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})

    assert login_response.status_code == 200
    assert "token" in login_response.json()
    assert _body_has_no_password(login_response.json(), pw)

    tok = login_response.json()["token"]
    client.headers["Authorization"] = f"Bearer {tok}"
    me_response = client.get("/auth/me")

    assert me_response.status_code == 200
    assert me_response.json()["email"] == email
    assert _body_has_no_password(me_response.json(), pw)


def test_tc016_stored_password_is_hashed_not_plaintext(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200

    stored = db_session.execute(select(User).where(User.email == email)).scalar_one()

    assert stored.password_hash != pw
    assert pw not in stored.password_hash
    assert stored.password_hash.startswith("$2")


def test_tc018_unknown_credentials_cannot_authenticate(client: TestClient) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})

    assert login_response.status_code == 401
    assert "token" not in login_response.json()

    me_response = client.get("/auth/me")

    assert me_response.status_code == 401


def test_tc019_wrong_password_fails_generically_without_exposing_stored_credential(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    wrong_pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": wrong_pw})

    assert login_response.status_code == 401
    assert _body_has_no_password(login_response.json(), pw)
    assert _body_has_no_password(login_response.json(), wrong_pw)


def test_tc021_no_registration_endpoint_is_exposed_by_the_api(client: TestClient) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 404
