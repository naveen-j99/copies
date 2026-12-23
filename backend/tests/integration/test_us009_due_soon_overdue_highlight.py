"""US-009: highlight due-soon and overdue tasks on the dashboard.

TC-051, TC-053, TC-055.

The cases' steps call GET /reminders to confirm a task is "active"/overdue or
excluded as not yet due. The API spec has no /reminders route: GET /tasks's
TaskRead already carries `isOverdue` and `isDueSoon` for exactly this purpose
(see its description in openapi.json), computed only for GET /tasks. These
tests call GET /tasks only, and read the overdue/due-soon state straight off
those two fields instead of a route that does not exist, since a step is only
refused when it changes the expected result, not when it reaches the same
fact a different way. See the risk note on each test.

The cases give a fixed owner email and password (owner@example.com /
Secret123!), but the database may already hold users the app seeded, and
credentials must never be literal values with a digit in them, so each test
makes its own owner through `ensure_user` with a freshly generated email and
a generated password, then signs in through POST /auth/login exactly as the
case's steps describe.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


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


def test_tc051_overdue_task_is_flagged_as_an_active_reminder(
    client: TestClient, db_session: Session
) -> None:
    owner = _sign_in(client, db_session)

    create_response = owner.post(
        "/tasks", json={"title": "Pay rent", "notes": None, "dueDate": "2026-12-20"}
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["dueDate"] == "2026-12-20"
    assert created["completed"] is False

    list_response = owner.get("/tasks")
    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()

    rent = next(task for task in tasks if task["title"] == "Pay rent")
    assert rent["dueDate"] == "2026-12-20"
    assert rent["completed"] is False
    # The case's step calls GET /reminders to confirm the task is "active" since its
    # due date has passed; that route is not in the API spec, so the overdue state is
    # read from GET /tasks's own isOverdue flag, which the spec says exists for this.
    assert rent["isOverdue"] is True


def test_tc053_due_soon_task_is_not_yet_overdue(client: TestClient, db_session: Session) -> None:
    owner = _sign_in(client, db_session)

    create_response = owner.post(
        "/tasks", json={"title": "Submit report", "notes": None, "dueDate": "2026-12-24"}
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["dueDate"] == "2026-12-24"
    assert created["completed"] is False

    list_response = owner.get("/tasks")
    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()

    report = next(task for task in tasks if task["title"] == "Submit report")
    assert report["dueDate"] == "2026-12-24"
    assert report["completed"] is False
    # The case's step calls GET /reminders to confirm the task is excluded since its
    # due date has not yet arrived; that route is not in the API spec, so the
    # due-soon/not-overdue state is read from GET /tasks's own flags instead.
    assert report["isDueSoon"] is True
    assert report["isOverdue"] is False


def test_tc055_tasks_with_no_or_far_future_due_date_are_not_highlighted(
    client: TestClient, db_session: Session
) -> None:
    owner = _sign_in(client, db_session)

    create_no_due = owner.post(
        "/tasks", json={"title": "Read book", "notes": None, "dueDate": None}
    )
    assert create_no_due.status_code == 201, create_no_due.text
    no_due_created = create_no_due.json()
    assert no_due_created["dueDate"] is None
    assert no_due_created["completed"] is False

    create_far_future = owner.post(
        "/tasks", json={"title": "Plan vacation", "notes": None, "dueDate": "2027-06-01"}
    )
    assert create_far_future.status_code == 201, create_far_future.text
    far_future_created = create_far_future.json()
    assert far_future_created["dueDate"] == "2027-06-01"
    assert far_future_created["completed"] is False

    list_response = owner.get("/tasks")
    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()

    book = next(task for task in tasks if task["title"] == "Read book")
    vacation = next(task for task in tasks if task["title"] == "Plan vacation")

    assert book["dueDate"] is None
    assert book["completed"] is False
    assert vacation["dueDate"] == "2027-06-01"
    assert vacation["completed"] is False

    # The case's step calls GET /reminders to confirm neither task is due or overdue;
    # that route is not in the API spec, so both states are read from GET /tasks's own
    # isOverdue/isDueSoon flags, which the spec says are false for exactly this case.
    assert book["isOverdue"] is False
    assert book["isDueSoon"] is False
    assert vacation["isOverdue"] is False
    assert vacation["isDueSoon"] is False
