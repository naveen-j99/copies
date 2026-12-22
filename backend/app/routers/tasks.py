"""GET /tasks: list the signed-in owner's own tasks.

Needed by US-001 (AC-001: a correct sign-in unlocks the owner's task dashboard;
AC-003: no valid session shows none of it) and US-003 (AC-006, AC-007: a session that
was signed out of, or has gone idle past its timeout, is refused exactly the same
way). `Depends(current_user)` (app/auth.py) is what makes all four cases behave
alike: missing, malformed, revoked and expired sessions are all the same generic 401.

Creating, editing, completing and deleting a task are later stories (US-004 and on)
and are not implemented here.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import Task, User

router = APIRouter(tags=["Tasks"])


class TaskRead(ApiModel):
    """GET /tasks: one of the owner's own tasks."""

    id: str
    title: str
    notes: str | None = None
    due_date: str | None = None
    completed: bool


@router.get(
    "/tasks",
    response_model=list[TaskRead],
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message}},
)
def list_tasks(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> list[TaskRead]:
    """AC-001/AC-003: only the signed-in owner's own tasks, never another owner's."""
    rows = session.scalars(
        select(Task).where(Task.user_id == user.id).order_by(Task.created_at)
    ).all()
    return [
        TaskRead(
            id=row.id,
            title=row.title,
            notes=row.notes,
            due_date=row.due_date.date().isoformat() if row.due_date else None,
            completed=row.completed,
        )
        for row in rows
    ]
