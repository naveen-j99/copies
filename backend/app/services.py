"""The backing services this application is configured to reach, and the session
lifecycle rules for US-003 (sign out and session expiry).

Each health-check entry maps a service to the environment variable that addresses it.
The session functions are the single place that decides whether a session still grants
access: revoked on sign-out (AC-006) or idle past `SESSION_IDLE_TIMEOUT_MINUTES`
(AC-007), so app/auth.py's request-time check and this story's unit tests exercise the
same rule.
"""

import os
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from sqlalchemy.orm import Session as DbSession

from app.models import Session as SessionRecord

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
