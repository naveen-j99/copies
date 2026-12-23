"""US-004: create a task with a title, optional notes and an optional due date.

TC-026, TC-028, TC-030.
"""

from fastapi.testclient import TestClient


def test_tc026_create_task_with_title_notes_and_due_date(auth_client: TestClient) -> None:
    create_response = auth_client.post(
        "/tasks",
        json={
            "title": "Renew passport",
            "notes": "Bring old passport and 2 photos",
            "dueDate": "2026-12-30",
        },
    )

    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["id"]
    assert created["completed"] is False
    assert created["title"] == "Renew passport"
    assert created["notes"] == "Bring old passport and 2 photos"
    assert created["dueDate"] == "2026-12-30"

    list_response = auth_client.get("/tasks")

    assert list_response.status_code == 200
    tasks = list_response.json()
    matching = [task for task in tasks if task["id"] == created["id"]]
    assert len(matching) == 1
    listed = matching[0]
    assert listed["title"] == "Renew passport"
    assert listed["notes"] == "Bring old passport and 2 photos"
    assert listed["dueDate"] == "2026-12-30"
    assert listed["completed"] is False


def test_tc028_reject_task_creation_with_no_title(auth_client: TestClient) -> None:
    create_response = auth_client.post(
        "/tasks",
        json={
            "title": "",
            "notes": "Pick up dry cleaning",
            "dueDate": "2027-01-05",
        },
    )

    assert create_response.status_code == 422, create_response.text
    body = create_response.json()
    assert "id" not in body
    assert any("title" in str(error).lower() for error in body["detail"])

    list_response = auth_client.get("/tasks")

    assert list_response.status_code == 200
    tasks = list_response.json()
    assert all(task.get("notes") != "Pick up dry cleaning" for task in tasks)


def test_tc030_create_task_without_a_due_date(auth_client: TestClient) -> None:
    create_response = auth_client.post(
        "/tasks",
        json={"title": "Water the plants"},
    )

    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["dueDate"] is None
    assert created["completed"] is False
    assert created["title"] == "Water the plants"

    list_response = auth_client.get("/tasks")

    assert list_response.status_code == 200
    tasks = list_response.json()
    matching = [task for task in tasks if task["id"] == created["id"]]
    assert len(matching) == 1
    listed = matching[0]
    assert listed["title"] == "Water the plants"
    assert listed["dueDate"] is None
