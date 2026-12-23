"""US-006: mark a task complete or reopen it.

TC-032, TC-034, TC-035, TC-036, TC-038, TC-039.

The cases name tasks T-5001, T-5002 and T-9999, but the API assigns a task's id when it
is created (there is no way to create a task with a chosen id), so each test creates its
own task through POST /tasks and uses the id the API returns, and uses a made-up id
(never one returned by the API) to stand in for T-9999, the non-existent task.
"""

from fastapi.testclient import TestClient


def test_tc032_mark_an_open_task_complete(auth_client: TestClient) -> None:
    create_response = auth_client.post("/tasks", json={"title": "Buy groceries"})
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["completed"] is False

    patch_response = auth_client.patch(f"/tasks/{created['id']}/status", json={"completed": True})

    assert patch_response.status_code == 200, patch_response.text
    assert patch_response.json()["completed"] is True

    get_response = auth_client.get(f"/tasks/{created['id']}")

    assert get_response.status_code == 200
    assert get_response.json()["completed"] is True


def test_tc034_mark_a_non_existent_task_complete_fails(auth_client: TestClient) -> None:
    patch_response = auth_client.patch("/tasks/T-9999/status", json={"completed": True})

    assert patch_response.status_code == 404, patch_response.text


def test_tc035_changing_task_status_without_signing_in_fails(
    client: TestClient, auth_client: TestClient
) -> None:
    create_response = auth_client.post("/tasks", json={"title": "Buy groceries"})
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["completed"] is False

    patch_response = client.patch(f"/tasks/{created['id']}/status", json={"completed": True})

    assert patch_response.status_code == 401, patch_response.text

    get_response = auth_client.get(f"/tasks/{created['id']}")

    assert get_response.status_code == 200
    assert get_response.json()["completed"] is False


def test_tc036_reopen_a_completed_task(auth_client: TestClient) -> None:
    create_response = auth_client.post("/tasks", json={"title": "Pay electricity bill"})
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    complete_response = auth_client.patch(
        f"/tasks/{created['id']}/status", json={"completed": True}
    )
    assert complete_response.status_code == 200, complete_response.text
    assert complete_response.json()["completed"] is True

    reopen_response = auth_client.patch(f"/tasks/{created['id']}/status", json={"completed": False})

    assert reopen_response.status_code == 200, reopen_response.text
    assert reopen_response.json()["completed"] is False

    get_response = auth_client.get(f"/tasks/{created['id']}")

    assert get_response.status_code == 200
    assert get_response.json()["completed"] is False


def test_tc038_reopen_a_non_existent_task_fails(auth_client: TestClient) -> None:
    patch_response = auth_client.patch("/tasks/T-9999/status", json={"completed": False})

    assert patch_response.status_code == 404, patch_response.text


def test_tc039_reopening_task_status_without_signing_in_fails(
    client: TestClient, auth_client: TestClient
) -> None:
    create_response = auth_client.post("/tasks", json={"title": "Pay electricity bill"})
    assert create_response.status_code == 201, create_response.text
    created = create_response.json()

    complete_response = auth_client.patch(
        f"/tasks/{created['id']}/status", json={"completed": True}
    )
    assert complete_response.status_code == 200, complete_response.text
    assert complete_response.json()["completed"] is True

    patch_response = client.patch(f"/tasks/{created['id']}/status", json={"completed": False})

    assert patch_response.status_code == 401, patch_response.text

    get_response = auth_client.get(f"/tasks/{created['id']}")

    assert get_response.status_code == 200
    assert get_response.json()["completed"] is True
