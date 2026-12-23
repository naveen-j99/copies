"""US-007: delete a task.

TC-040, TC-042, TC-043.

The cases name tasks T-3001, T-3003 and T-9999, but the API assigns a task's id when it
is created (there is no way to create a task with a chosen id), so each test creates its
own task through POST /tasks and uses the id the API returns, and uses a made-up id
(never one returned by the API) to stand in for T-9999, the non-existent task.
"""

from fastapi.testclient import TestClient


def test_tc040_delete_an_existing_task_removes_it(auth_client: TestClient) -> None:
    create_response = auth_client.post("/tasks", json={"title": "Buy groceries"})
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    list_response = auth_client.get("/tasks")
    assert list_response.status_code == 200
    tasks = list_response.json()
    matching = [task for task in tasks if task["id"] == created["id"]]
    assert len(matching) == 1
    assert matching[0]["title"] == "Buy groceries"

    delete_response = auth_client.delete(f"/tasks/{created['id']}")

    assert delete_response.status_code in (200, 204), delete_response.text

    list_after_response = auth_client.get("/tasks")
    assert list_after_response.status_code == 200
    tasks_after = list_after_response.json()
    assert all(task["id"] != created["id"] for task in tasks_after)

    get_response = auth_client.get(f"/tasks/{created['id']}")
    assert get_response.status_code == 404, get_response.text


def test_tc042_deleting_a_non_existent_task_fails(auth_client: TestClient) -> None:
    create_response = auth_client.post("/tasks", json={"title": "Pay rent"})
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    before_response = auth_client.get("/tasks")
    assert before_response.status_code == 200
    before_tasks = before_response.json()

    delete_response = auth_client.delete("/tasks/T-9999")

    assert delete_response.status_code == 404, delete_response.text

    after_response = auth_client.get("/tasks")
    assert after_response.status_code == 200
    after_tasks = after_response.json()
    assert after_tasks == before_tasks
    assert any(task["id"] == created["id"] for task in after_tasks)


def test_tc043_task_data_remains_fully_unchanged_without_a_delete_call(
    auth_client: TestClient,
) -> None:
    create_response = auth_client.post(
        "/tasks",
        json={
            "title": "Buy groceries",
            "notes": "Weekly shop",
            "dueDate": "2026-12-24T00:00:00",
        },
    )
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["completed"] is False

    first_get_response = auth_client.get(f"/tasks/{created['id']}")
    assert first_get_response.status_code == 200
    first_task = first_get_response.json()
    assert first_task["title"] == "Buy groceries"
    assert first_task["notes"] == "Weekly shop"
    assert first_task["dueDate"] == "2026-12-24T00:00:00"
    assert first_task["completed"] is False

    list_response = auth_client.get("/tasks")
    assert list_response.status_code == 200
    tasks = list_response.json()
    assert any(task["id"] == created["id"] for task in tasks)

    # No DELETE request is ever sent here, representing a cancelled confirmation.

    second_get_response = auth_client.get(f"/tasks/{created['id']}")
    assert second_get_response.status_code == 200
    second_task = second_get_response.json()
    assert second_task == first_task
