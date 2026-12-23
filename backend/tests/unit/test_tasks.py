"""Unit tests for US-004: task creation and listing logic (app/services.py).

These exercise app/services.py's task functions directly, against an in-memory
database, never the migrated schema, so they need no PostgreSQL to run.
"""

import secrets
from collections.abc import Iterator
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.database import Base
from app.services import create_task, list_tasks, parse_due_date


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


def test_ac008_creates_a_task_not_completed_with_the_details_given(
    db_session: Session, owner_id: str
) -> None:
    row = create_task(
        db_session,
        user_id=owner_id,
        title="Renew passport",
        notes="Bring old passport and 2 photos",
        due_date="2026-12-30",
    )
    assert row.id
    assert row.title == "Renew passport"
    assert row.notes == "Bring old passport and 2 photos"
    assert row.due_date is not None
    assert row.due_date.date().isoformat() == "2026-12-30"
    assert row.completed is False


def test_ac008_created_task_appears_in_the_owners_list(db_session: Session, owner_id: str) -> None:
    create_task(db_session, user_id=owner_id, title="Renew passport", notes=None, due_date=None)
    rows = list_tasks(db_session, user_id=owner_id)
    assert [row.title for row in rows] == ["Renew passport"]


def test_ac009_rejects_a_missing_title(db_session: Session, owner_id: str) -> None:
    with pytest.raises(ValueError):
        create_task(
            db_session, user_id=owner_id, title="", notes="Pick up dry cleaning", due_date=None
        )


def test_ac009_rejects_a_blank_title(db_session: Session, owner_id: str) -> None:
    with pytest.raises(ValueError):
        create_task(db_session, user_id=owner_id, title="   ", notes=None, due_date=None)


def test_ac009_no_task_is_saved_when_the_title_is_missing(
    db_session: Session, owner_id: str
) -> None:
    with pytest.raises(ValueError):
        create_task(
            db_session, user_id=owner_id, title="", notes="Pick up dry cleaning", due_date=None
        )
    rows = list_tasks(db_session, user_id=owner_id)
    assert rows == []


def test_ac010_creates_a_task_with_no_due_date(db_session: Session, owner_id: str) -> None:
    row = create_task(
        db_session, user_id=owner_id, title="Water the plants", notes=None, due_date=None
    )
    assert row.due_date is None
    assert row.completed is False


def test_ac010_parse_due_date_accepts_none() -> None:
    assert parse_due_date(None) is None


def test_ac010_parse_due_date_accepts_an_iso_date() -> None:
    parsed = parse_due_date("2027-01-05")
    assert parsed is not None
    assert parsed.date().isoformat() == "2027-01-05"


def test_ac010_parse_due_date_rejects_a_malformed_value() -> None:
    with pytest.raises(ValueError):
        parse_due_date("not-a-date")


def test_ac017_lists_tasks_with_and_without_a_due_date(db_session: Session, owner_id: str) -> None:
    create_task(db_session, user_id=owner_id, title="Pay rent", notes=None, due_date="2026-12-25")
    create_task(db_session, user_id=owner_id, title="Buy groceries", notes=None, due_date=None)
    rows = list_tasks(db_session, user_id=owner_id)
    by_title = {row.title: row for row in rows}
    assert by_title["Pay rent"].due_date is not None
    assert by_title["Pay rent"].due_date.date().isoformat() == "2026-12-25"
    assert by_title["Buy groceries"].due_date is None
    assert all(row.completed is False for row in rows)


def test_ac018_empty_list_for_an_owner_with_no_tasks(db_session: Session, owner_id: str) -> None:
    assert list_tasks(db_session, user_id=owner_id) == []


def test_tasks_are_scoped_to_their_owner(db_session: Session, owner_id: str) -> None:
    other_email = f"owner-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=other_email, password=pw, role=USER_ROLE)
    other = find_user(db_session, other_email)
    assert other is not None
    create_task(db_session, user_id=owner_id, title="Mine", notes=None, due_date=None)
    create_task(db_session, user_id=other.id, title="Theirs", notes=None, due_date=None)
    rows = list_tasks(db_session, user_id=owner_id)
    assert [row.title for row in rows] == ["Mine"]
