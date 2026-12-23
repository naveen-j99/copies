"""Track whether a task's in-app reminder was dismissed (US-011).

AC-025: dismissing a task's reminder, without completing the task, stops it from
appearing in GET /reminders. `reminder_dismissed_at` records when that happened so a
later edit to the task's due date can (in a future story) re-arm the reminder; for now
it is simply set once and checked as "is it set".

Revision ID: 0005
Revises: 0004
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | None = None
depends_on: str | None = None


def _has_column(table_name: str, column_name: str) -> bool:
    """True when the column is already there. The migration may run against a database
    that already has it (e.g. a test database kept between runs), and adding a column
    that already exists must not fail the whole upgrade."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    return any(col["name"] == column_name for col in inspector.get_columns(table_name))


def upgrade() -> None:
    if not _has_column("tasks", "reminder_dismissed_at"):
        op.add_column(
            "tasks",
            sa.Column("reminder_dismissed_at", sa.DateTime(timezone=True), nullable=True),
        )


def downgrade() -> None:
    if _has_column("tasks", "reminder_dismissed_at"):
        op.drop_column("tasks", "reminder_dismissed_at")
