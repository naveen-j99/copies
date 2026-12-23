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
| GET | /health | health | `backend/app/main.py:90` | Liveness probe, and the only route here that is not a stub. |
| GET | /reminders | list_reminders | `backend/app/routers/reminders.py:41` | — |
| POST | /reminders/{task_id}/dismiss | dismiss_reminder | `backend/app/routers/reminders.py:56` | — |
| GET | /tasks | list_tasks | `backend/app/routers/tasks.py:58` | — |
| POST | /tasks | create_task | `backend/app/routers/tasks.py:73` | — |
| DELETE | /tasks/{id} | delete_task | `backend/app/routers/tasks.py:181` | — |
| GET | /tasks/{id} | get_task | `backend/app/routers/tasks.py:104` | — |
| PUT | /tasks/{id} | update_task | `backend/app/routers/tasks.py:124` | — |
| PATCH | /tasks/{id}/status | update_task_status | `backend/app/routers/tasks.py:158` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
_Code matches the designed API._
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `f2a2e2a`
<!-- sdlc:auto:end source -->
