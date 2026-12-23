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


def upgrade() -> None:
    op.add_column(
        "tasks",
        sa.Column("reminder_dismissed_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("tasks", "reminder_dismissed_at")
