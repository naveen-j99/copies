"""GET /reminders and POST /reminders/{task_id}/dismiss: in-app due-task reminders.

Needed by US-011 (AC-024: an open task whose due date has arrived or passed shows as an
in-app reminder while the owner is signed in; AC-025: marking the task complete or
dismissing its reminder stops it from appearing; AC-026: an owner with no due tasks sees
none). `Depends(current_user)` (app/auth.py) scopes every reminder to the signed-in
owner's own tasks, the same way app/routers/tasks.py does.

These are stubs: the logic that computes which tasks are due and that records a
dismissal is written in a later step.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN, TASK_NOT_FOUND
from app.models import Task, User
from app.schemas import ReminderDismissResponse, ReminderRead
from app.services import dismiss_reminder as dismiss_reminder_record
from app.services import list_reminders as list_reminder_records

router = APIRouter(tags=["Reminders"])


def _to_read(row: Task) -> ReminderRead:
    due_date_value = None
    if row.due_date is not None:
        naive_due_date = row.due_date.replace(tzinfo=None)
        due_date_value = (
            naive_due_date.isoformat()
            if row.due_date_has_time
            else naive_due_date.date().isoformat()
        )
    return ReminderRead(task_id=row.id, title=row.title, due_date=due_date_value)


@router.get(
    "/reminders",
    response_model=list[ReminderRead],
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message}},
)
def list_reminders(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> list[ReminderRead]:
    """AC-024: open, non-dismissed tasks whose due date has arrived or passed.
    AC-026: an empty list when none are due."""
    rows = list_reminder_records(session, user_id=user.id)
    return [_to_read(row) for row in rows]


@router.post(
    "/reminders/{task_id}/dismiss",
    response_model=ReminderDismissResponse,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
        TASK_NOT_FOUND.status_code: {"description": TASK_NOT_FOUND.message},
    },
)
def dismiss_reminder(
    task_id: str,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> ReminderDismissResponse:
    """AC-025: dismisses the task's in-app reminder without completing the task."""
    row = dismiss_reminder_record(session, user_id=user.id, task_id=task_id)
    if row is None:
        raise HTTPException(TASK_NOT_FOUND.status_code, TASK_NOT_FOUND.message)
    session.commit()
    return ReminderDismissResponse(dismissed=True)
