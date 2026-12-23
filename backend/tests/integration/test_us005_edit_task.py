"""US-005: edit an existing task's title, notes and due date.

TC-022, TC-024.
"""

from fastapi.testclient import TestClient


def test_tc022_edit_task_title_notes_and_due_date(auth_client: TestClient) -> None:
    create_response = auth_client.post(
        "/tasks",
        json={
            "title": "Buy groceries",
            "notes": "Milk, eggs",
            "dueDate": "2027-01-05T10:00:00",
        },
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    update_response = auth_client.put(
        f"/tasks/{created['id']}",
        json={
            "title": "Buy groceries and bread",
            "notes": "Milk, eggs, bread",
            "dueDate": "2027-01-06T15:00:00",
        },
    )

    assert update_response.status_code == 200, update_response.text
    updated = update_response.json()
    assert updated["id"] == created["id"]
    assert updated["title"] == "Buy groceries and bread"
    assert updated["notes"] == "Milk, eggs, bread"
    assert updated["dueDate"] == "2027-01-06T15:00:00"

    list_response = auth_client.get("/tasks")

    assert list_response.status_code == 200
    tasks = list_response.json()
    matching = [task for task in tasks if task["id"] == created["id"]]
    assert len(matching) == 1
    listed = matching[0]
    assert listed["title"] == "Buy groceries and bread"
    assert listed["notes"] == "Milk, eggs, bread"
    assert listed["dueDate"] == "2027-01-06T15:00:00"


def test_tc024_reject_edit_with_empty_title(auth_client: TestClient) -> None:
    create_response = auth_client.post(
        "/tasks",
        json={
            "title": "Pay rent",
            "notes": "Due monthly",
            "dueDate": "2027-01-01T01:00:00",
        },
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    update_response = auth_client.put(
        f"/tasks/{created['id']}",
        json={
            "title": "",
            "notes": "Due monthly",
            "dueDate": "2027-01-01T01:00:00",
        },
    )

    assert update_response.status_code == 422, update_response.text
    body = update_response.json()
    assert any("title" in str(error).lower() for error in body["detail"])

    get_response = auth_client.get(f"/tasks/{created['id']}")

    assert get_response.status_code == 200
    task = get_response.json()
    assert task["title"] == "Pay rent"
