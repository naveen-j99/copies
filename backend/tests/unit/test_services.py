"""Unit tests for the session lifecycle rules in app/services.py (US-003).

AC-006: a session ends on sign-out. AC-007: a session expires after a period of
inactivity. These exercise `is_session_active` and friends directly, against an
in-memory session row, with no HTTP layer and no database required.
"""

import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.database import Base
from app.models import Session as SessionRecord
from app.models import Task
from app.services import (
    DEFAULT_DUE_SOON_WINDOW_DAYS,
    DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES,
    create_task,
    delete_task,
    dismiss_reminder,
    due_soon_window_days,
    get_task,
    is_reminder_due,
    is_session_active,
    list_reminders,
    list_tasks,
    session_idle_timeout,
    task_due_status,
    update_task,
    update_task_status,
)


def _session(*, last_seen_at: datetime, revoked_at: datetime | None = None) -> SessionRecord:
    return SessionRecord(
        id="session-1",
        user_id="user-1",
        last_seen_at=last_seen_at,
        revoked_at=revoked_at,
    )


def test_ac007_session_idle_timeout_defaults_when_unset(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SESSION_IDLE_TIMEOUT_MINUTES", raising=False)

    assert session_idle_timeout() == timedelta(minutes=DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES)


def test_ac007_session_idle_timeout_reads_the_configured_minutes(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "2")

    assert session_idle_timeout() == timedelta(minutes=2)


def test_ac007_session_idle_timeout_falls_back_on_a_bad_value(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "not-a-number")

    assert session_idle_timeout() == timedelta(minutes=DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES)


def test_ac007_a_fresh_session_is_active(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "2")
    session_row = _session(last_seen_at=datetime.now(UTC))

    assert is_session_active(session_row) is True


def test_ac007_a_session_idle_past_the_timeout_is_not_active(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "2")
    session_row = _session(last_seen_at=datetime.now(UTC) - timedelta(minutes=3))

    assert is_session_active(session_row) is False


def test_ac007_a_session_within_the_timeout_is_still_active(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "2")
    session_row = _session(last_seen_at=datetime.now(UTC) - timedelta(minutes=1))

    assert is_session_active(session_row) is True


def test_ac007_a_naive_last_seen_at_is_treated_as_utc(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "2")
    session_row = _session(
        last_seen_at=datetime.now(UTC).replace(tzinfo=None) - timedelta(minutes=1)
    )

    assert is_session_active(session_row) is True


def test_ac006_a_revoked_session_is_never_active(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SESSION_IDLE_TIMEOUT_MINUTES", "2")
    session_row = _session(last_seen_at=datetime.now(UTC), revoked_at=datetime.now(UTC))

    assert is_session_active(session_row) is False


def test_configured_services_reports_whether_its_variable_is_set(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.services import configured_services

    monkeypatch.delenv("REDIS_URL", raising=False)
    assert configured_services()["redis-queue"] is False

    monkeypatch.setenv("REDIS_URL", "redis://example:6379/0")
    assert configured_services()["redis-queue"] is True


def test_ac020_due_soon_window_days_defaults_when_unset(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DUE_SOON_WINDOW_DAYS", raising=False)
    assert due_soon_window_days() == DEFAULT_DUE_SOON_WINDOW_DAYS


def test_ac020_due_soon_window_days_reads_the_configured_value(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "5")
    assert due_soon_window_days() == 5


def test_ac020_due_soon_window_days_falls_back_on_a_bad_value(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "not-a-number")
    assert due_soon_window_days() == DEFAULT_DUE_SOON_WINDOW_DAYS


def _task(*, due_date: datetime | None, completed: bool = False) -> Task:
    return Task(
        id="task-1",
        user_id="user-1",
        title="Task",
        notes=None,
        due_date=due_date,
        due_date_has_time=False,
        completed=completed,
    )


def test_ac019_a_past_due_date_is_overdue_not_due_soon(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "2")
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 20, tzinfo=UTC))
    assert task_due_status(row, now=now) == (True, False)


def test_ac020_a_due_date_within_the_window_is_due_soon_not_overdue(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "2")
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 24, tzinfo=UTC))
    assert task_due_status(row, now=now) == (False, True)


def test_ac020_a_due_date_at_the_edge_of_the_window_is_due_soon(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "2")
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 25, tzinfo=UTC))
    assert task_due_status(row, now=now) == (False, True)


def test_ac021_no_due_date_is_neither_overdue_nor_due_soon() -> None:
    row = _task(due_date=None)
    assert task_due_status(row) == (False, False)


def test_ac021_a_due_date_well_in_the_future_is_neither(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "2")
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2027, 6, 1, tzinfo=UTC))
    assert task_due_status(row, now=now) == (False, False)


def test_ac021_a_completed_task_is_neither_even_when_overdue(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DUE_SOON_WINDOW_DAYS", "2")
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 20, tzinfo=UTC), completed=True)
    assert task_due_status(row, now=now) == (False, False)


@pytest.fixture
def db_session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine, autoflush=False, expire_on_commit=False) as session:
        yield session
    engine.dispose()


@pytest.fixture
def owner_id(db_session: Session) -> str:
    email = f"owner-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    return user.id


def test_ac011_updates_the_title_notes_and_due_date(db_session: Session, owner_id: str) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Buy groceries", notes="Milk, eggs", due_date=None
    )
    updated = update_task(
        db_session,
        user_id=owner_id,
        task_id=row.id,
        title="Buy groceries and bread",
        notes="Milk, eggs, bread",
        due_date="2027-01-06",
    )
    assert updated is not None
    assert updated.title == "Buy groceries and bread"
    assert updated.notes == "Milk, eggs, bread"
    assert updated.due_date is not None
    assert updated.due_date.date().isoformat() == "2027-01-06"


def test_ac011_get_task_fetches_the_owners_task(db_session: Session, owner_id: str) -> None:
    row = create_task(db_session, user_id=owner_id, title="Pay rent", notes=None, due_date=None)
    fetched = get_task(db_session, user_id=owner_id, task_id=row.id)
    assert fetched is not None
    assert fetched.id == row.id


def test_ac011_get_task_is_none_for_another_owners_task(db_session: Session, owner_id: str) -> None:
    other_email = f"owner-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=other_email, password=pw, role=USER_ROLE)
    other = find_user(db_session, other_email)
    assert other is not None
    row = create_task(db_session, user_id=other.id, title="Theirs", notes=None, due_date=None)
    assert get_task(db_session, user_id=owner_id, task_id=row.id) is None


def test_ac011_get_task_is_none_for_an_unknown_id(db_session: Session, owner_id: str) -> None:
    assert get_task(db_session, user_id=owner_id, task_id=str(uuid4())) is None


def test_ac012_rejects_a_cleared_title(db_session: Session, owner_id: str) -> None:
    row = create_task(db_session, user_id=owner_id, title="Pay rent", notes=None, due_date=None)
    with pytest.raises(ValueError):
        update_task(
            db_session, user_id=owner_id, task_id=row.id, title="", notes=None, due_date=None
        )


def test_ac012_no_change_is_saved_when_the_title_is_cleared(
    db_session: Session, owner_id: str
) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Pay rent", notes="Due monthly", due_date=None
    )
    with pytest.raises(ValueError):
        update_task(
            db_session,
            user_id=owner_id,
            task_id=row.id,
            title="   ",
            notes="Due monthly",
            due_date=None,
        )
    fetched = get_task(db_session, user_id=owner_id, task_id=row.id)
    assert fetched is not None
    assert fetched.title == "Pay rent"


def test_ac011_update_task_is_none_for_an_unknown_id(db_session: Session, owner_id: str) -> None:
    assert (
        update_task(
            db_session,
            user_id=owner_id,
            task_id=str(uuid4()),
            title="Anything",
            notes=None,
            due_date=None,
        )
        is None
    )


def test_ac013_marks_a_not_completed_task_complete(db_session: Session, owner_id: str) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Buy groceries", notes=None, due_date=None
    )
    assert row.completed is False
    updated = update_task_status(db_session, user_id=owner_id, task_id=row.id, completed=True)
    assert updated is not None
    assert updated.completed is True
    fetched = get_task(db_session, user_id=owner_id, task_id=row.id)
    assert fetched is not None
    assert fetched.completed is True


def test_ac013_marking_an_unknown_task_complete_is_none(db_session: Session, owner_id: str) -> None:
    assert (
        update_task_status(db_session, user_id=owner_id, task_id=str(uuid4()), completed=True)
        is None
    )


def test_ac013_marking_another_owners_task_complete_is_none(
    db_session: Session, owner_id: str
) -> None:
    other_email = f"owner-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=other_email, password=pw, role=USER_ROLE)
    other = find_user(db_session, other_email)
    assert other is not None
    row = create_task(db_session, user_id=other.id, title="Theirs", notes=None, due_date=None)
    assert update_task_status(db_session, user_id=owner_id, task_id=row.id, completed=True) is None


def test_ac014_reopens_a_completed_task(db_session: Session, owner_id: str) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Pay electricity bill", notes=None, due_date=None
    )
    update_task_status(db_session, user_id=owner_id, task_id=row.id, completed=True)
    reopened = update_task_status(db_session, user_id=owner_id, task_id=row.id, completed=False)
    assert reopened is not None
    assert reopened.completed is False
    fetched = get_task(db_session, user_id=owner_id, task_id=row.id)
    assert fetched is not None
    assert fetched.completed is False


def test_ac014_reopening_an_unknown_task_is_none(db_session: Session, owner_id: str) -> None:
    assert (
        update_task_status(db_session, user_id=owner_id, task_id=str(uuid4()), completed=False)
        is None
    )


def test_ac015_deletes_a_task_so_it_can_no_longer_be_fetched(
    db_session: Session, owner_id: str
) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Buy groceries", notes=None, due_date=None
    )
    assert delete_task(db_session, user_id=owner_id, task_id=row.id) is True
    assert get_task(db_session, user_id=owner_id, task_id=row.id) is None


def test_ac015_deleting_removes_it_from_the_owners_list(db_session: Session, owner_id: str) -> None:
    row = create_task(db_session, user_id=owner_id, title="Pay rent", notes=None, due_date=None)
    delete_task(db_session, user_id=owner_id, task_id=row.id)
    assert list_tasks(db_session, user_id=owner_id) == []


def test_ac015_deleting_an_unknown_task_is_false(db_session: Session, owner_id: str) -> None:
    assert delete_task(db_session, user_id=owner_id, task_id=str(uuid4())) is False


def test_ac015_deleting_another_owners_task_is_false(db_session: Session, owner_id: str) -> None:
    other_email = f"owner-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=other_email, password=pw, role=USER_ROLE)
    other = find_user(db_session, other_email)
    assert other is not None
    row = create_task(db_session, user_id=other.id, title="Theirs", notes=None, due_date=None)
    assert delete_task(db_session, user_id=owner_id, task_id=row.id) is False
    assert get_task(db_session, user_id=other.id, task_id=row.id) is not None


def test_ac016_a_task_untouched_by_delete_keeps_its_data(
    db_session: Session, owner_id: str
) -> None:
    row = create_task(
        db_session,
        user_id=owner_id,
        title="Buy groceries",
        notes="Weekly shop",
        due_date="2026-12-24",
    )
    fetched = get_task(db_session, user_id=owner_id, task_id=row.id)
    assert fetched is not None
    assert fetched.title == "Buy groceries"
    assert fetched.notes == "Weekly shop"
    assert fetched.completed is False


def test_ac024_a_past_due_date_is_a_due_reminder() -> None:
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 20, tzinfo=UTC))
    assert is_reminder_due(row, now=now) is True


def test_ac024_a_due_date_today_is_a_due_reminder() -> None:
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 23, tzinfo=UTC))
    assert is_reminder_due(row, now=now) is True


def test_ac026_a_future_due_date_is_not_a_due_reminder() -> None:
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 24, tzinfo=UTC))
    assert is_reminder_due(row, now=now) is False


def test_ac026_no_due_date_is_not_a_due_reminder() -> None:
    row = _task(due_date=None)
    assert is_reminder_due(row) is False


def test_ac025_a_completed_task_is_not_a_due_reminder(monkeypatch: pytest.MonkeyPatch) -> None:
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 20, tzinfo=UTC), completed=True)
    assert is_reminder_due(row, now=now) is False


def test_ac025_a_dismissed_task_is_not_a_due_reminder() -> None:
    now = datetime(2026, 12, 23, 9, 0, tzinfo=UTC)
    row = _task(due_date=datetime(2026, 12, 20, tzinfo=UTC))
    row.reminder_dismissed_at = datetime(2026, 12, 22, tzinfo=UTC)
    assert is_reminder_due(row, now=now) is False


def test_ac024_list_reminders_includes_an_overdue_open_task(
    db_session: Session, owner_id: str
) -> None:
    row = create_task(
        db_session,
        user_id=owner_id,
        title="Pay electricity bill",
        notes=None,
        due_date="2020-01-01",
    )
    reminders = list_reminders(db_session, user_id=owner_id)
    assert [reminder.id for reminder in reminders] == [row.id]


def test_ac026_list_reminders_is_empty_without_a_due_task(
    db_session: Session, owner_id: str
) -> None:
    create_task(
        db_session, user_id=owner_id, title="Plan birthday party", notes=None, due_date="2099-01-01"
    )
    create_task(db_session, user_id=owner_id, title="Water plants", notes=None, due_date=None)
    assert list_reminders(db_session, user_id=owner_id) == []


def test_ac025_dismissing_a_reminder_stops_it_appearing(db_session: Session, owner_id: str) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Call plumber", notes=None, due_date="2020-01-01"
    )
    dismissed = dismiss_reminder(db_session, user_id=owner_id, task_id=row.id)
    assert dismissed is not None
    assert dismissed.reminder_dismissed_at is not None
    assert list_reminders(db_session, user_id=owner_id) == []


def test_ac025_completing_a_task_stops_its_reminder_appearing(
    db_session: Session, owner_id: str
) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Submit tax form", notes=None, due_date="2020-01-01"
    )
    update_task_status(db_session, user_id=owner_id, task_id=row.id, completed=True)
    assert list_reminders(db_session, user_id=owner_id) == []


def test_ac025_dismissing_an_unknown_task_is_none(db_session: Session, owner_id: str) -> None:
    assert dismiss_reminder(db_session, user_id=owner_id, task_id=str(uuid4())) is None


def test_ac025_dismissing_another_owners_task_is_none(db_session: Session, owner_id: str) -> None:
    other_email = f"owner-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=other_email, password=pw, role=USER_ROLE)
    other = find_user(db_session, other_email)
    assert other is not None
    row = create_task(
        db_session, user_id=other.id, title="Theirs", notes=None, due_date="2020-01-01"
    )
    assert dismiss_reminder(db_session, user_id=owner_id, task_id=row.id) is None
    assert list_reminders(db_session, user_id=other.id) == [row]
