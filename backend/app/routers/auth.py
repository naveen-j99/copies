"""Routes for US-001: sign in to access private tasks.

POST /auth/login verifies the owner's email and password and issues an opaque session
token. GET /auth/me returns the signed-in owner's identity, so the SPA can guard the
dashboard route. Both already have their verification, hashing and token logic in
app/auth.py (the platform's sign-in kit, used by the seed script, the test fixtures and
the smoke check since before this story existed); this module only declares the two
routes the approved API spec names, with the request/response models (app/schemas.py)
and error codes (app/errors.py) this story's acceptance criteria call for.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user, find_user, issue_token, verify_password
from app.database import get_db
from app.errors import INVALID_CREDENTIALS, NOT_SIGNED_IN
from app.models import User
from app.schemas import LoginRequest, LoginResponse, OwnerIdentity

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/login",
    response_model=LoginResponse,
    responses={
        INVALID_CREDENTIALS.status_code: {"description": INVALID_CREDENTIALS.message},
    },
)
def login(body: LoginRequest, session: Annotated[Session, Depends(get_db)]) -> LoginResponse:
    """AC-001: correct credentials sign the owner in. AC-002: a wrong email or password
    gets the same generic error either way (NFR-004)."""
    user = find_user(session, body.email.strip())
    if user is None or not verify_password(body.password, user.password_hash or ""):
        raise HTTPException(INVALID_CREDENTIALS.status_code, INVALID_CREDENTIALS.message)
    return LoginResponse(token=issue_token(user))


@router.get(
    "/me",
    response_model=OwnerIdentity,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.message},
    },
)
def me(user: Annotated[User, Depends(current_user)]) -> OwnerIdentity:
    """AC-003: only a valid session resolves an identity; no session or an invalid one
    is refused (NFR-003), which is what lets the SPA guard the dashboard route."""
    return OwnerIdentity(id=user.id, email=user.email, role=user.role)
