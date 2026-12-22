"""US-003: sign out and session expiry.

TC-009, TC-011, TC-012, TC-014.

TC-009, TC-012 and TC-014 each call GET /tasks, which this story's endpoints do not
include (only POST /auth/logout and GET /auth/me are in scope here). There is no API or
fixture outside the auth routes to create a task, but /tasks is only used here to prove
that a session token no longer (or still) grants access, so the calls are made as the
cases say and read for their status code.

TC-012 and TC-014 depend on the test environment's session inactivity timeout being
configured to 2 minutes; no setting for that timeout is documented in TESTING.md or
backend/app/seed.py, so the tests wait the real wall-clock time the cases give (3
minutes and 1 minute) against whatever timeout the running app enforces, rather than
configuring one themselves.
"""

import secrets
import time

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"maria-{secrets.token_urlsafe(8)}@example.com".replace("_", "-").replace("=", "")


def test_tc009_sign_out_revokes_the_session_token(client: TestClient, db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200
    tok = login_response.json()["token"]
    assert tok

    client.headers["Authorization"] = f"Bearer {tok}"
    logout_response = client.post("/auth/logout")
    assert logout_response.status_code == 200

    tasks_response = client.get("/tasks")
    assert tasks_response.status_code == 401


def test_tc011_sign_out_fails_without_an_active_session(client: TestClient) -> None:
    client.headers["Authorization"] = "Bearer expired-token-123"

    response = client.post("/auth/logout")

    assert response.status_code == 401


def test_tc012_session_expires_after_the_inactivity_timeout(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200
    tok = login_response.json()["token"]
    assert tok

    client.headers["Authorization"] = f"Bearer {tok}"
    time.sleep(180)

    tasks_response = client.get("/tasks")

    assert tasks_response.status_code == 401


def test_tc014_session_remains_valid_before_the_inactivity_timeout_is_reached(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200
    tok = login_response.json()["token"]
    assert tok

    client.headers["Authorization"] = f"Bearer {tok}"
    time.sleep(60)

    tasks_response = client.get("/tasks")

    assert tasks_response.status_code == 200
