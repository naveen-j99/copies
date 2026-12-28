"""US-010: use the app in a mobile browser.

TC-066, TC-069.

These cases test the mobile dashboard's underlying behaviour through the API: the data
GET /tasks returns (so the mobile dashboard can render the list, due dates and
highlighting without extra calls) and the actions behind the touch controls (create,
edit, complete, delete). Mobile rendering and touch reachability themselves are not
exercised by the API; these tests only confirm the backend side the mobile UI depends on.

The cases name owner-1 (Olivia), but the API assigns ownership from the signed-in
session, so each test uses `auth_client`, which signs in as a freshly created user, and
creates its own tasks through the API rather than reusing a fixed owner id.
"""

from fastapi.testclient import TestClient


def test_tc066_tasks_endpoint_returns_full_data_for_compact_mobile_rendering(
    auth_client: TestClient,
) -> None:
    overdue = auth_client.post(
        "/tasks", json={"title": "Call the plumber", "dueDate": "2026-12-20"}
    )
    assert overdue.status_code == 201, overdue.text

    due_soon = auth_client.post("/tasks", json={"title": "Pay rent", "dueDate": "2026-12-29"})
    assert due_soon.status_code == 201, due_soon.text

    future = auth_client.post("/tasks", json={"title": "Write blog post", "dueDate": "2027-06-01"})
    assert future.status_code == 201, future.text

    no_due_date = auth_client.post("/tasks", json={"title": "Clean garage"})
    assert no_due_date.status_code == 201, no_due_date.text

    list_response = auth_client.get("/tasks")

    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()

    created_ids = {
        overdue.json()["id"],
        due_soon.json()["id"],
        future.json()["id"],
        no_due_date.json()["id"],
    }
    matching = [task for task in tasks if task["id"] in created_ids]
    assert len(matching) == 4

    by_title = {task["title"]: task for task in matching}

    plumber = by_title["Call the plumber"]
    assert plumber["dueDate"] == "2026-12-20"
    assert plumber["completed"] is False
    assert plumber["isOverdue"] is True

    rent = by_title["Pay rent"]
    assert rent["dueDate"] == "2026-12-29"
    assert rent["completed"] is False
    assert rent["isDueSoon"] is True

    blog_post = by_title["Write blog post"]
    assert blog_post["dueDate"] == "2027-06-01"
    assert blog_post["completed"] is False
    assert blog_post["isOverdue"] is False
    assert blog_post["isDueSoon"] is False

    garage = by_title["Clean garage"]
    assert garage["dueDate"] is None
    assert garage["completed"] is False
    assert garage["isOverdue"] is False
    assert garage["isDueSoon"] is False


def test_tc069_create_edit_complete_and_delete_actions_succeed_via_api(
    auth_client: TestClient,
) -> None:
    create_response = auth_client.post(
        "/tasks", json={"title": "Buy groceries", "notes": None, "dueDate": None}
    )

    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert created["title"] == "Buy groceries"
    assert created["completed"] is False

    update_response = auth_client.put(
        f"/tasks/{created['id']}",
        json={"title": "Buy groceries and milk", "notes": None, "dueDate": None},
    )

    assert update_response.status_code == 200, update_response.text
    updated = update_response.json()
    assert updated["title"] == "Buy groceries and milk"

    complete_response = auth_client.patch(
        f"/tasks/{created['id']}/status", json={"completed": True}
    )

    assert complete_response.status_code == 200, complete_response.text
    assert complete_response.json()["completed"] is True

    delete_response = auth_client.delete(f"/tasks/{created['id']}")

    assert delete_response.status_code in (200, 204), delete_response.text

    get_response = auth_client.get(f"/tasks/{created['id']}")
    assert get_response.status_code == 404, get_response.text

    list_response = auth_client.get("/tasks")
    assert list_response.status_code == 200, list_response.text
    tasks = list_response.json()
    assert all(task["id"] != created["id"] for task in tasks)
