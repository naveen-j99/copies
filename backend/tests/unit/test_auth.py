"""Unit tests for the credential verification, token issuance and session validation
logic behind POST /auth/login, GET /auth/me and POST /auth/logout (US-001, US-003).

These exercise app/auth.py directly, underneath the HTTP layer, so a failure here
points straight at the hashing, lookup, token or session logic rather than at routing.
"""

import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import (
    USER_ROLE,
    current_session,
    current_user,
    ensure_user,
    find_user,
    hash_password,
    issue_token,
    verify_password,
)
from app.database import Base
from app.services import revoke_session, session_idle_timeout


def _email() -> str:
    return f"unit-{uuid4().hex[:12]}@example.com"


@pytest.fixture
def db_session() -> Iterator[Session]:
    """An isolated, in-memory database: these tests exercise app/auth.py's own logic,
    never the migrated schema, so they need no PostgreSQL to run."""
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine, autoflush=False, expire_on_commit=False) as session:
        yield session
    engine.dispose()


def test_ac001_correct_password_verifies_against_its_hash() -> None:
    pw = secrets.token_urlsafe(16)
    hashed = hash_password(pw)

    assert verify_password(pw, hashed) is True


def test_ac001_find_user_locates_an_existing_owner_by_email(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    user = find_user(db_session, email)

    assert user is not None
    assert user.email == email


def test_ac001_issued_token_resolves_back_to_the_same_owner(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None

    token = issue_token(db_session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    resolved = current_user(credentials, db_session)

    assert resolved.email == email


def test_ac002_wrong_password_does_not_verify_against_the_stored_hash() -> None:
    hashed = hash_password(secrets.token_urlsafe(16))

    assert verify_password(secrets.token_urlsafe(16), hashed) is False


def test_ac002_unknown_email_finds_no_user(db_session: Session) -> None:
    assert find_user(db_session, _email()) is None


def test_ac002_verify_password_rejects_a_value_that_is_not_a_bcrypt_hash() -> None:
    # A stored hash should always be a real bcrypt hash, but the check must fail
    # closed, not raise, if it is ever something else.
    assert verify_password(secrets.token_urlsafe(16), "not-a-bcrypt-hash") is False


def test_ac003_no_credentials_are_refused(db_session: Session) -> None:
    with pytest.raises(HTTPException) as exc_info:
        current_user(None, db_session)

    assert exc_info.value.status_code == 401


def test_ac003_a_malformed_token_is_refused(db_session: Session) -> None:
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials="expired-token-7f3a9c")

    with pytest.raises(HTTPException) as exc_info:
        current_user(credentials, db_session)

    assert exc_info.value.status_code == 401


def test_ac003_a_token_for_a_user_that_no_longer_exists_is_refused(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)

    db_session.delete(user)
    db_session.flush()

    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    with pytest.raises(HTTPException) as exc_info:
        current_user(credentials, db_session)

    assert exc_info.value.status_code == 401


def test_ac006_a_revoked_session_no_longer_resolves_an_owner(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    session_row = current_session(credentials, db_session)
    revoke_session(db_session, session_row)

    with pytest.raises(HTTPException) as exc_info:
        current_user(credentials, db_session)

    assert exc_info.value.status_code == 401


def test_ac006_logging_out_twice_refuses_the_second_time(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    session_row = current_session(credentials, db_session)
    revoke_session(db_session, session_row)

    with pytest.raises(HTTPException) as exc_info:
        current_session(credentials, db_session)

    assert exc_info.value.status_code == 401


def test_ac007_a_session_idle_past_the_timeout_is_refused(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    session_row = current_session(credentials, db_session)
    session_row.last_seen_at = datetime.now(UTC) - session_idle_timeout() - timedelta(seconds=1)
    db_session.flush()

    with pytest.raises(HTTPException) as exc_info:
        current_user(credentials, db_session)

    assert exc_info.value.status_code == 401


def test_ac007_a_session_used_within_the_timeout_stays_valid(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    session_row = current_session(credentials, db_session)
    session_row.last_seen_at = datetime.now(UTC) - (session_idle_timeout() / 2)
    db_session.flush()

    resolved = current_user(credentials, db_session)

    assert resolved.email == email


def test_ac007_using_a_session_resets_its_inactivity_clock(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_token(db_session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    session_row = current_session(credentials, db_session)
    old_last_seen = session_row.last_seen_at
    session_row.last_seen_at = datetime.now(UTC) - (session_idle_timeout() / 2)
    db_session.flush()

    current_user(credentials, db_session)

    session_row = current_session(credentials, db_session)
    assert session_row.last_seen_at > old_last_seen


def test_ensure_user_is_idempotent_for_an_existing_email(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)

    created_first = ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    created_second = ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    assert created_first is True
    assert created_second is False
