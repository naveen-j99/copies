"""Track whether a task's due date was given with a time of day (US-004/US-005).

A due date may be saved as a plain date ("2026-12-30") or as a date and time
("2027-01-06T15:00:00"); the API returns it in the same shape it was given
(AC-009/AC-010/AC-011). Since both shapes can store the same midnight instant, this
flag is the only way to tell them apart again when the task is read back.

Revision ID: 0004
Revises: 0003
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column(
        "tasks",
        sa.Column(
            "due_date_has_time",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.alter_column("tasks", "due_date_has_time", server_default=None)


def downgrade() -> None:
    op.drop_column("tasks", "due_date_has_time")
