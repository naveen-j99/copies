"""Error codes the API returns.

One constant per error, pairing its HTTP status with the short, generic message a route
sends back. A route lists these in its `responses=` so the OpenAPI document (and the
client generated from it) describe them, and a handler raises `HTTPException` with the
same status and message, so the two never drift apart.
"""

from dataclasses import dataclass

from fastapi import status


@dataclass(frozen=True)
class ErrorCode:
    status_code: int
    message: str


# POST /auth/login: wrong email, wrong password, or an email that does not exist. One
# generic error for all three, so the response never reveals which field was wrong
# (AC-002, NFR-004).
INVALID_CREDENTIALS = ErrorCode(status.HTTP_401_UNAUTHORIZED, "Wrong email or password.")

# GET /auth/me (and any other route behind sign-in): no token, a malformed token, an
# expired token, or a token for a user that no longer exists. One generic error for all
# of them, so none of it is disclosed to the caller (AC-003, NFR-003).
NOT_SIGNED_IN = ErrorCode(status.HTTP_401_UNAUTHORIZED, "Sign in first.")

# POST /tasks and PUT /tasks/{id}: a task saved without a title (AC-009, AC-012). Notes
# and due date are optional, so only a missing title is rejected.
TITLE_REQUIRED = ErrorCode(status.HTTP_422_UNPROCESSABLE_ENTITY, "A title is required.")

# GET /tasks/{id} and PUT /tasks/{id}: no task with that id exists, or it belongs to
# another owner. One generic error for both, so the response never discloses whether
# the task exists for someone else (AC-011).
TASK_NOT_FOUND = ErrorCode(status.HTTP_404_NOT_FOUND, "Task not found.")
