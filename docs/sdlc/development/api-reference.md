# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:152` | — |
| POST | /auth/login | login | `backend/app/routers/auth.py:28` | AC-001: correct credentials sign the owner in. AC-002: a wrong email or password |
| POST | /auth/logout | logout | `backend/app/routers/auth.py:59` | — |
| GET | /auth/me | me | `backend/app/auth.py:160` | — |
| GET | /auth/me | me | `backend/app/routers/auth.py:44` | AC-003: only a valid session resolves an identity; no session or an invalid one |
| GET | /health | health | `backend/app/main.py:89` | Liveness probe, and the only route here that is not a stub. |
| GET | /tasks | list_tasks | `backend/app/routers/tasks.py:38` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /tasks/{id}
- GET /reminders
- GET /tasks/{id}
- PATCH /tasks/{id}/status
- POST /reminders/{task_id}/dismiss
- POST /tasks
- PUT /tasks/{id}
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `3da5978`
<!-- sdlc:auto:end source -->
