"""Unit tests for the session lifecycle rules in app/services.py (US-003).

AC-006: a session ends on sign-out. AC-007: a session expires after a period of
inactivity. These exercise `is_session_active` and friends directly, against an
in-memory session row, with no HTTP layer and no database required.
"""

from datetime import UTC, datetime, timedelta

import pytest

from app.models import Session as SessionRecord
from app.services import (
    DEFAULT_SESSION_IDLE_TIMEOUT_MINUTES,
    is_session_active,
    session_idle_timeout,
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
