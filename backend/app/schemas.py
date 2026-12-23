"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class LoginRequest(ApiModel):
    """POST /auth/login: the owner's email and password."""

    email: str
    password: str


class LoginResponse(ApiModel):
    """POST /auth/login: the opaque session token to send back as a bearer token.

    "token", not "access_token": one word reads the same in camelCase, and it is a name
    the platform's smoke check looks for.
    """

    token: str


class OwnerIdentity(ApiModel):
    """GET /auth/me: the signed-in owner, for the SPA to guard the dashboard route."""

    id: str
    email: str
    role: str


class LogoutResponse(ApiModel):
    """POST /auth/logout: confirms the current session was revoked (AC-006)."""

    revoked: bool = True


class TaskCreate(ApiModel):
    """POST /tasks: a new task. Title is required (AC-009); notes and due date are
    optional (AC-010)."""

    title: str
    notes: str | None = None
    due_date: str | None = None


class TaskRead(ApiModel):
    """GET /tasks, GET /tasks/{id}, POST /tasks and PUT /tasks/{id}: one of the owner's
    own tasks, as created, fetched, listed or edited (AC-008, AC-010, AC-011).

    `is_overdue` and `is_due_soon` are set only for GET /tasks, so the dashboard can
    highlight an open task whose due date has passed (AC-019) or falls within the
    due-soon window (AC-020). A task with no due date, or one well in the future, has
    both false (AC-021)."""

    id: str
    title: str
    notes: str | None = None
    due_date: str | None = None
    completed: bool
    is_overdue: bool = False
    is_due_soon: bool = False


class TaskUpdate(ApiModel):
    """PUT /tasks/{id}: the task's edited title, notes and due date. Title is required
    (AC-012); notes and due date may be cleared by sending null."""

    title: str
    notes: str | None = None
    due_date: str | None = None


class TaskStatusUpdate(ApiModel):
    """PATCH /tasks/{id}/status: marks a task complete or reopens it (AC-013, AC-014)."""

    completed: bool


class TaskDeleteResponse(ApiModel):
    """DELETE /tasks/{id}: confirms the owner's task was deleted (AC-015)."""

    deleted: bool = True


class ReminderRead(ApiModel):
    """GET /reminders: one of the signed-in owner's open, non-dismissed tasks whose due
    date has arrived or passed (AC-024). A task that is completed, dismissed, or whose
    due date is in the future never appears here (AC-025, AC-026)."""

    task_id: str
    title: str
    due_date: str


class ReminderDismissResponse(ApiModel):
    """POST /reminders/{task_id}/dismiss: confirms the task's in-app reminder was
    dismissed, without completing the task (AC-025)."""

    dismissed: bool = True
