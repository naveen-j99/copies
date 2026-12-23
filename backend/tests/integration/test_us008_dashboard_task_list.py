"""US-008: view personal task list with due dates.

TC-045, TC-047, TC-048, TC-049.

The cases give fixed owner emails and passwords (owner@example.com, owner5@example.com,
ownerA@example.com, ownerB@example.com, owner3@example.com), but the database may
already hold users the app seeded, and credentials must never be literal values with a
digit in them, so each test makes its own owner through `ensure_user` with a freshly
generated email and a generated password, then signs in through POST /auth/login exactly
as the case's steps describe.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.main import app


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"owner-{uuid4().hex[:12]}@example.com"


def _sign_in(client: TestClient, db_session: Session) -> TestClient:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200, login_response.text
    tok = login_response.json()["token"]
    assert tok

    client.headers["Authorization"] = f"Bearer {tok}"
    return client


def test_tc045_list_tasks_with_and_without_due_dates(
    client: TestClient, db_session: Session
) -> None:
    owner = _sign_in(client, db_session)

    create_with_due = owner.post("/tasks", json={"title": "Pay rent", "dueDate": "2026-12-25"})
    assert create_with_due.status_code == 201, create_with_due.text

    create_without_due = owner.post("/tasks", json={"title": "Buy groceries"})
    assert create_without_due.status_code == 201, create_without_due.text

    list_response = owner.get("/tasks")

    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()

    rent = next(task for task in tasks if task["title"] == "Pay rent")
    groceries = next(task for task in tasks if task["title"] == "Buy groceries")

    assert rent["dueDate"] == "2026-12-25"
    assert groceries["dueDate"] is None


def test_tc047_unauthenticated_request_to_list_tasks_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    owner = _sign_in(TestClient(app), db_session)
    create_response = owner.post("/tasks", json={"title": "Renew license", "dueDate": "2027-01-02"})
    assert create_response.status_code == 201, create_response.text

    tasks_response = client.get("/tasks")

    assert tasks_response.status_code in (401, 403)
    body = tasks_response.json()
    assert "Renew license" not in str(body)


def test_tc048_one_owners_task_list_never_includes_another_owners_tasks(
    client: TestClient, db_session: Session
) -> None:
    owner_a = _sign_in(TestClient(app), db_session)
    create_a = owner_a.post(
        "/tasks", json={"title": "Owner A private task", "dueDate": "2027-01-05"}
    )
    assert create_a.status_code == 201, create_a.text

    owner_b = _sign_in(client, db_session)
    create_b = owner_b.post("/tasks", json={"title": "Owner B shopping list"})
    assert create_b.status_code == 201, create_b.text

    list_response = owner_b.get("/tasks")

    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()

    titles = [task["title"] for task in tasks]
    assert "Owner B shopping list" in titles
    assert "Owner A private task" not in titles

    shopping_list = next(task for task in tasks if task["title"] == "Owner B shopping list")
    assert shopping_list["dueDate"] is None


def test_tc049_empty_task_list_returned_for_owner_with_no_tasks(
    client: TestClient, db_session: Session
) -> None:
    owner = _sign_in(client, db_session)

    list_response = owner.get("/tasks")

    assert list_response.status_code == 200, list_response.text
    assert list_response.json() == []
