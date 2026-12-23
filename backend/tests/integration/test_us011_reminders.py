"""US-011: see an in-app reminder when a task is due.

TC-057, TC-059, TC-060, TC-061, TC-064.

The cases name a fixed owner (Alice, alice@example.com) and tasks with ids like T-5001,
but the API assigns a task's id when it is created and credentials must never be literal
values with a digit in them, so each test signs in through `auth_client` (a freshly made
owner) and creates its own tasks through POST /tasks, using the ids the API returns. A
made-up id (never one returned by the API) stands in for T-9999, the non-existent task.
"""

from fastapi.testclient import TestClient


def test_tc057_reminders_list_includes_a_task_whose_due_date_has_passed(
    auth_client: TestClient,
) -> None:
    create_response = auth_client.post(
        "/tasks", json={"title": "Pay electricity bill", "notes": None, "dueDate": "2026-12-20"}
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    reminders_response = auth_client.get("/reminders")

    assert reminders_response.status_code == 200, reminders_response.text
    reminders = reminders_response.json()
    task_ids = [reminder["taskId"] for reminder in reminders]
    assert created["id"] in task_ids


def test_tc059_dismissing_a_reminder_removes_it_from_the_reminders_list(
    auth_client: TestClient,
) -> None:
    create_response = auth_client.post(
        "/tasks", json={"title": "Call plumber", "notes": None, "dueDate": "2026-12-22"}
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    reminders_before = auth_client.get("/reminders")
    assert reminders_before.status_code == 200, reminders_before.text
    assert created["id"] in [reminder["taskId"] for reminder in reminders_before.json()]

    dismiss_response = auth_client.post(f"/reminders/{created['id']}/dismiss")

    assert dismiss_response.status_code == 200, dismiss_response.text
    assert dismiss_response.json()["dismissed"] is True

    reminders_after = auth_client.get("/reminders")
    assert reminders_after.status_code == 200, reminders_after.text
    assert created["id"] not in [reminder["taskId"] for reminder in reminders_after.json()]


def test_tc060_completing_a_task_removes_its_reminder_from_the_reminders_list(
    auth_client: TestClient,
) -> None:
    create_response = auth_client.post(
        "/tasks", json={"title": "Submit tax form", "notes": None, "dueDate": "2026-12-21"}
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    reminders_before = auth_client.get("/reminders")
    assert reminders_before.status_code == 200, reminders_before.text
    assert created["id"] in [reminder["taskId"] for reminder in reminders_before.json()]

    status_response = auth_client.patch(f"/tasks/{created['id']}/status", json={"completed": True})
    assert status_response.status_code == 200, status_response.text
    assert status_response.json()["completed"] is True

    reminders_after = auth_client.get("/reminders")
    assert reminders_after.status_code == 200, reminders_after.text
    assert created["id"] not in [reminder["taskId"] for reminder in reminders_after.json()]


def test_tc061_dismissing_a_reminder_for_a_task_that_does_not_exist_fails(
    auth_client: TestClient,
) -> None:
    dismiss_response = auth_client.post("/reminders/T-9999/dismiss")

    assert dismiss_response.status_code == 404, dismiss_response.text


def test_tc064_reminders_list_is_empty_when_no_tasks_are_due(auth_client: TestClient) -> None:
    far_future_response = auth_client.post(
        "/tasks", json={"title": "Plan birthday party", "notes": None, "dueDate": "2026-12-30"}
    )
    assert far_future_response.status_code == 201, far_future_response.text

    no_due_date_response = auth_client.post(
        "/tasks", json={"title": "Water plants", "notes": None, "dueDate": None}
    )
    assert no_due_date_response.status_code == 201, no_due_date_response.text

    reminders_response = auth_client.get("/reminders")

    assert reminders_response.status_code == 200, reminders_response.text
    assert reminders_response.json() == []
