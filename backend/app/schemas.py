"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class LoginRequest(ApiModel):
    """POST /auth/login: the owner's email and password."""

    email: str
    password: str


class LoginResponse(ApiModel):
    """POST /auth/login: the opaque session token to send back as a bearer token.

    "token", not "access_token": one word reads the same in camelCase, and it is a name
    the platform's smoke check looks for.
    """

    token: str


class OwnerIdentity(ApiModel):
    """GET /auth/me: the signed-in owner, for the SPA to guard the dashboard route."""

    id: str
    email: str
    role: str


class LogoutResponse(ApiModel):
    """POST /auth/logout: confirms the current session was revoked (AC-006)."""

    revoked: bool = True
