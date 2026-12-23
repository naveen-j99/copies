"""The backing services this application is configured to reach, and the session
lifecycle rules for US-003 (sign out and session expiry).

Each health-check entry maps a service to the environment variable that addresses it.
The session functions are the single place that decides whether a session still grants
access: revoked on sign-out (AC-006) or idle past `SESSION_IDLE_TIMEOUT_MINUTES`
(AC-007), so app/auth.py's request-time check and this story's unit tests exercise the
same rule.
"""

import os
from datetime import UTC, date, datetime, timedelta
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession

from app.models import Session as SessionRecord
from app.models import Task

SERVICES = {
    "redis-queue": "REDIS_URL",
}


def configured_services() -> dict[str, bool]:
    """Each service mapped to whether its connection variable is set."""
    return {name: bool(os.getenv(var)) for name, var in SERVICES.items()}


DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES = 30


def session_idle_timeout() -> timedelta:
    """How long a session may sit idle before it expires (AC-007). Configurable so the
    test environment can set it short (e.g. 2 minutes) without touching the logic."""
    minutes = os.getenv("SESSION_IDLE_TIMEOUT_MINUTES", str(DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES))
    try:
        value = int(minutes)
    except ValueError:
        value = DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES
    return timedelta(minutes=value)


def _aware(moment: datetime) -> datetime:
    return moment if moment.tzinfo is not None else moment.replace(tzinfo=UTC)


def create_session(db: DbSession, user_id: str) -> SessionRecord:
    """A new, freshly-active session for a just-authenticated owner."""
    session_row = SessionRecord(id=str(uuid4()), user_id=user_id, last_seen_at=datetime.now(UTC))
    db.add(session_row)
    db.flush()
    return session_row


def find_session(db: DbSession, session_id: str) -> SessionRecord | None:
    return db.get(SessionRecord, session_id)


def is_session_active(session_row: SessionRecord, *, now: datetime | None = None) -> bool:
    """AC-006: a session that was signed out of is never active again. AC-007: a session
    idle past the inactivity timeout is treated as expired."""
    if session_row.revoked_at is not None:
        return False
    moment = now or datetime.now(UTC)
    return moment - _aware(session_row.last_seen_at) <= session_idle_timeout()


def touch_session(db: DbSession, session_row: SessionRecord) -> None:
    """Resets the inactivity clock: called on every request the session succeeds."""
    session_row.last_seen_at = datetime.now(UTC)
    db.flush()


def revoke_session(db: DbSession, session_row: SessionRecord) -> None:
    """AC-006: ends the session so it no longer grants access."""
    session_row.revoked_at = datetime.now(UTC)
    db.flush()


def parse_due_date(value: str | None) -> datetime | None:
    """AC-010: no due date given means none is stored. A due date given is either an
    ISO date (YYYY-MM-DD) or a full ISO date-time (YYYY-MM-DDTHH:MM:SS); anything else
    is rejected."""
    if value is None or value == "":
        return None
    if "T" in value:
        try:
            parsed_dt = datetime.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("due_date must be an ISO date or date-time.") from exc
        return parsed_dt if parsed_dt.tzinfo is not None else parsed_dt.replace(tzinfo=UTC)
    try:
        parsed = date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError("due_date must be an ISO date (YYYY-MM-DD).") from exc
    return datetime(parsed.year, parsed.month, parsed.day, tzinfo=UTC)


DEFAULT_DUE_SOON_WINDOW_DAYS = 2


def due_soon_window_days() -> int:
    """How many days ahead (inclusive of today) count as due-soon (AC-020).
    Configurable so the test environment can tune the window without touching the
    logic. Falls back to the default when unset or not a valid integer."""
    value = os.getenv("DUE_SOON_WINDOW_DAYS", str(DEFAULT_DUE_SOON_WINDOW_DAYS))
    try:
        return int(value)
    except ValueError:
        return DEFAULT_DUE_SOON_WINDOW_DAYS


def task_due_status(task: Task, *, now: datetime | None = None) -> tuple[bool, bool]:
    """Classifies an open task's due date for the dashboard (AC-019, AC-020, AC-021).

    Returns (is_overdue, is_due_soon). A completed task, or one with no due date, is
    neither. An open task whose due date's calendar day has already passed is overdue.
    One whose due date falls within the due-soon window (today through
    `due_soon_window_days()` days ahead, inclusive) is due soon. One further out, or
    with no due date, is neither."""
    if task.completed or task.due_date is None:
        return False, False
    moment = now or datetime.now(UTC)
    today = _aware(moment).date()
    due_day = _aware(task.due_date).date()
    if due_day < today:
        return True, False
    if due_day <= today + timedelta(days=due_soon_window_days()):
        return False, True
    return False, False


def is_reminder_due(task: Task, *, now: datetime | None = None) -> bool:
    """AC-024: an open, non-dismissed task whose due date's calendar day has arrived or
    passed. AC-025: a completed or dismissed task is never due. AC-026: a task with no
    due date, or one in the future, is never due."""
    if task.completed or task.reminder_dismissed_at is not None or task.due_date is None:
        return False
    moment = now or datetime.now(UTC)
    today = _aware(moment).date()
    due_day = _aware(task.due_date).date()
    return due_day <= today


def list_reminders(db: DbSession, *, user_id: str) -> list[Task]:
    """AC-024/AC-026: the signed-in owner's open, non-dismissed tasks whose due date
    has arrived or passed, oldest due date first."""
    rows = db.scalars(select(Task).where(Task.user_id == user_id).order_by(Task.due_date)).all()
    return [row for row in rows if is_reminder_due(row)]


def dismiss_reminder(db: DbSession, *, user_id: str, task_id: str) -> Task | None:
    """AC-025: dismisses a task's in-app reminder without completing the task. Returns
    None when the task does not exist, or belongs to another owner."""
    row = get_task(db, user_id=user_id, task_id=task_id)
    if row is None:
        return None
    row.reminder_dismissed_at = datetime.now(UTC)
    db.flush()
    return row


def _due_date_has_time(value: str | None) -> bool:
    """Whether the due date given included a time of day, so it can be read back in
    the same shape it was saved (AC-009/AC-010/AC-011)."""
    return bool(value) and "T" in value


def create_task(
    db: DbSession, *, user_id: str, title: str, notes: str | None, due_date: str | None
) -> Task:
    """AC-008: saves a task as not completed with the title, notes and due date given.
    AC-009: a title that is missing or blank is rejected and nothing is saved. AC-010: no
    due date given is stored as no due date."""
    cleaned_title = title.strip()
    if not cleaned_title:
        raise ValueError("A title is required.")
    due = parse_due_date(due_date)
    now = datetime.now(UTC)
    task_row = Task(
        id=str(uuid4()),
        user_id=user_id,
        title=cleaned_title,
        notes=notes,
        due_date=due,
        due_date_has_time=_due_date_has_time(due_date),
        completed=False,
        created_at=now,
        updated_at=now,
    )
    db.add(task_row)
    db.flush()
    return task_row


def list_tasks(db: DbSession, *, user_id: str) -> list[Task]:
    """AC-001/AC-003: only the signed-in owner's own tasks, oldest first."""
    return list(
        db.scalars(select(Task).where(Task.user_id == user_id).order_by(Task.created_at)).all()
    )


def get_task(db: DbSession, *, user_id: str, task_id: str) -> Task | None:
    """AC-011: fetch a single task owned by the signed-in owner. Returns None when the
    task does not exist, or belongs to another owner: the two cases never resolve
    differently (US-005 keeps the generic not-found error)."""
    row = db.get(Task, task_id)
    if row is None or row.user_id != user_id:
        return None
    return row


def update_task(
    db: DbSession,
    *,
    user_id: str,
    task_id: str,
    title: str,
    notes: str | None,
    due_date: str | None,
) -> Task | None:
    """AC-011: edit a task's title, notes and due date, and return the updated row.
    AC-012: a missing or blank title is rejected and nothing is saved. Returns None
    when the task does not exist, or belongs to another owner."""
    row = get_task(db, user_id=user_id, task_id=task_id)
    if row is None:
        return None
    cleaned_title = title.strip()
    if not cleaned_title:
        raise ValueError("A title is required.")
    due = parse_due_date(due_date)
    row.title = cleaned_title
    row.notes = notes
    row.due_date = due
    row.due_date_has_time = _due_date_has_time(due_date)
    row.updated_at = datetime.now(UTC)
    db.flush()
    return row


def update_task_status(
    db: DbSession, *, user_id: str, task_id: str, completed: bool
) -> Task | None:
    """AC-013: marks a not-completed task complete. AC-014: reopens a completed task
    back to not-completed. Returns None when the task does not exist, or belongs to
    another owner."""
    row = get_task(db, user_id=user_id, task_id=task_id)
    if row is None:
        return None
    row.completed = completed
    row.updated_at = datetime.now(UTC)
    db.flush()
    return row


def delete_task(db: DbSession, *, user_id: str, task_id: str) -> bool:
    """AC-015: removes a task owned by the signed-in owner. Returns False when the task
    does not exist, or belongs to another owner, so the two cases never resolve
    differently (same generic not-found error as US-005/US-006)."""
    row = get_task(db, user_id=user_id, task_id=task_id)
    if row is None:
        return False
    db.delete(row)
    db.flush()
    return True
