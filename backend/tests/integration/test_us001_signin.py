"""US-001: sign in to access private tasks.

TC-001, TC-003, TC-004, TC-006, TC-008.

TC-001, TC-006 and TC-008 each call GET /tasks, which this story's endpoints do not
include (only POST /auth/login and GET /auth/me are in scope here; /tasks belongs to
later stories such as US-004/US-008, not started at the time of writing). There is no
API or fixture to create a task, so the precondition task ("Buy groceries" due 25 Dec
2026) cannot be made. The calls and assertions are written exactly as the test cases
require; until /tasks exists they are expected to fail with 404 rather than the
200/401 the cases expect.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"owner-{uuid4().hex[:12]}@example.com"


def test_tc001_correct_credentials_log_the_owner_in_and_unlock_their_tasks(
    client: TestClient, db_session: Session
) -> None:
    email = "alice@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})

    assert login_response.status_code == 200
    tok = login_response.json()["token"]
    assert tok

    client.headers["Authorization"] = f"Bearer {tok}"
    tasks_response = client.get("/tasks")

    assert tasks_response.status_code == 200
    titles = [task.get("title") for task in tasks_response.json()]
    due_dates = [task.get("dueDate") for task in tasks_response.json()]
    assert "Buy groceries" in titles
    assert "2026-12-25" in due_dates


def test_tc003_wrong_password_is_rejected_with_a_generic_error(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    wrong_pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    response = client.post("/auth/login", json={"email": email, "password": wrong_pw})

    assert response.status_code == 401
    assert "token" not in response.json()


def test_tc004_unknown_email_is_rejected_with_the_same_generic_error_as_wrong_password(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    wrong_pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    wrong_password_response = client.post(
        "/auth/login", json={"email": email, "password": wrong_pw}
    )

    unknown_email_response = client.post(
        "/auth/login", json={"email": _email(), "password": wrong_pw}
    )

    assert wrong_password_response.status_code == 401
    assert unknown_email_response.status_code == 401
    assert unknown_email_response.json() == wrong_password_response.json()
    assert "token" not in unknown_email_response.json()


def test_tc006_dashboard_data_is_blocked_without_a_valid_session(client: TestClient) -> None:
    me_response = client.get("/auth/me")
    tasks_response = client.get("/tasks")

    assert me_response.status_code == 401
    assert tasks_response.status_code == 401


def test_tc008_invalid_or_expired_session_token_is_rejected_same_as_no_token(
    client: TestClient,
) -> None:
    client.headers["Authorization"] = "Bearer expired-token-7f3a9c"

    me_response = client.get("/auth/me")
    tasks_response = client.get("/tasks")

    assert me_response.status_code == 401
    assert tasks_response.status_code == 401
