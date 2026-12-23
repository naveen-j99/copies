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

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN, TASK_NOT_FOUND, TITLE_REQUIRED
from app.models import Task, User
from app.schemas import TaskCreate, TaskDeleteResponse, TaskRead, TaskStatusUpdate, TaskUpdate
from app.services import create_task as create_task_record
from app.services import delete_task as delete_task_record
from app.services import get_task as get_task_record
from app.services import list_tasks as list_task_records
from app.services import task_due_status
from app.services import update_task as update_task_record
from app.services import update_task_status as update_task_status_record

router = APIRouter(tags=["Tasks"])


def _to_read(row: Task, *, with_due_status: bool = False) -> TaskRead:
    due_date_value = None
    if row.due_date is not None:
        naive_due_date = row.due_date.replace(tzinfo=None)
        due_date_value = (
            naive_due_date.isoformat()
            if row.due_date_has_time
            else naive_due_date.date().isoformat()
        )
    is_overdue = False
    is_due_soon = False
    if with_due_status:
        is_overdue, is_due_soon = task_due_status(row)
    return TaskRead(
        id=row.id,
        title=row.title,
        notes=row.notes,
        due_date=due_date_value,
        completed=row.completed,
        is_overdue=is_overdue,
        is_due_soon=is_due_soon,
    )


@router.get(
    "/tasks",
    response_model=list[TaskRead],
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message}},
)
def list_tasks(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> list[TaskRead]:
    """AC-001/AC-003: only the signed-in owner's own tasks, never another owner's.
    AC-019/AC-020/AC-021: each open task carries its overdue/due-soon status."""
    rows = list_task_records(session, user_id=user.id)
    return [_to_read(row, with_due_status=True) for row in rows]


@router.post(
    "/tasks",
    response_model=TaskRead,
    status_code=201,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
        TITLE_REQUIRED.status_code: {"description": TITLE_REQUIRED.message},
    },
)
def create_task(
    body: TaskCreate,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TaskRead:
    """AC-008: creates a task with a title, optional notes and an optional due date, as
    not completed. AC-009: a missing title is rejected and nothing is saved. AC-010: no
    due date is saved and listed as no due date."""
    try:
        row = create_task_record(
            session,
            user_id=user.id,
            title=body.title,
            notes=body.notes,
            due_date=body.due_date,
        )
    except ValueError as exc:
        raise HTTPException(TITLE_REQUIRED.status_code, [TITLE_REQUIRED.message]) from exc
    session.commit()
    return _to_read(row)


@router.get(
    "/tasks/{id}",
    response_model=TaskRead,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
        TASK_NOT_FOUND.status_code: {"description": TASK_NOT_FOUND.message},
    },
)
def get_task(
    id: str,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TaskRead:
    """AC-011: fetch a single task owned by the signed-in owner."""
    row = get_task_record(session, user_id=user.id, task_id=id)
    if row is None:
        raise HTTPException(TASK_NOT_FOUND.status_code, TASK_NOT_FOUND.message)
    return _to_read(row)


@router.put(
    "/tasks/{id}",
    response_model=TaskRead,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
        TASK_NOT_FOUND.status_code: {"description": TASK_NOT_FOUND.message},
        TITLE_REQUIRED.status_code: {"description": TITLE_REQUIRED.message},
    },
)
def update_task(
    id: str,
    body: TaskUpdate,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TaskRead:
    """AC-011: edit a task's title, notes and due date. AC-012: a cleared title is
    rejected and the task keeps its original details."""
    try:
        row = update_task_record(
            session,
            user_id=user.id,
            task_id=id,
            title=body.title,
            notes=body.notes,
            due_date=body.due_date,
        )
    except ValueError as exc:
        raise HTTPException(TITLE_REQUIRED.status_code, [TITLE_REQUIRED.message]) from exc
    if row is None:
        raise HTTPException(TASK_NOT_FOUND.status_code, TASK_NOT_FOUND.message)
    session.commit()
    return _to_read(row)


@router.patch(
    "/tasks/{id}/status",
    response_model=TaskRead,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
        TASK_NOT_FOUND.status_code: {"description": TASK_NOT_FOUND.message},
    },
)
def update_task_status(
    id: str,
    body: TaskStatusUpdate,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TaskRead:
    """AC-013: marks a not-completed task complete. AC-014: reopens a completed task
    back to not-completed."""
    row = update_task_status_record(session, user_id=user.id, task_id=id, completed=body.completed)
    if row is None:
        raise HTTPException(TASK_NOT_FOUND.status_code, TASK_NOT_FOUND.message)
    session.commit()
    return _to_read(row)


@router.delete(
    "/tasks/{id}",
    response_model=TaskDeleteResponse,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
        TASK_NOT_FOUND.status_code: {"description": TASK_NOT_FOUND.message},
    },
)
def delete_task(
    id: str,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TaskDeleteResponse:
    """AC-015: deletes a task owned by the signed-in owner, after client-side
    confirmation. AC-016: a cancelled confirmation never calls this route, so the task
    is left unchanged."""
    deleted = delete_task_record(session, user_id=user.id, task_id=id)
    if not deleted:
        raise HTTPException(TASK_NOT_FOUND.status_code, TASK_NOT_FOUND.message)
    session.commit()
    return TaskDeleteResponse(deleted=True)
