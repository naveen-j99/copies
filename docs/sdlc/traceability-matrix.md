# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign in to access private tasks | US-001 | 1 | GET /auth/me, POST /auth/login, api, db, owner, session, spa | backend/app/errors.py, backend/app/main.py, backend/app/routers/auth.py, backend/app/schemas.py, backend/tests/integration/test_us001_signin.py +7 more | 6257e96 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-002 | EPIC-001 | Owner credentials stored securely | US-002 | 1 | api, db, owner | backend/tests/integration/test_us002_owner_credentials.py, frontend/playwright.config.ts, frontend/src/api/openapi.json, frontend/src/api/schema.ts, frontend/src/blocks/auth-form.tsx +19 more | 3fa57d3 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-003 | EPIC-001 | Sign out and session expiry | US-003 | 1 | GET /auth/me, POST /auth/logout, api, session, spa | .env.example, README.md, backend/alembic/versions/0002_sessions.py, backend/app/auth.py, backend/app/models.py +12 more | 565c068 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-004 | EPIC-002 | Create a task | US-004 | 2 | GET /tasks, POST /tasks, api, db, spa, task | backend/app/errors.py, backend/app/routers/tasks.py, backend/app/schemas.py, backend/app/services.py, backend/tests/integration/test_us004_create_task.py +7 more | 9d704b2 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-005 | EPIC-002 | Edit a task | US-005 | 2 | GET /tasks/{id}, PUT /tasks/{id}, api, db, spa, task | backend/app/errors.py, backend/app/routers/tasks.py, backend/app/schemas.py, backend/app/services.py, backend/tests/integration/test_us005_edit_task.py +5 more | 2c08d93 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-006 | EPIC-002 | Mark a task complete or reopen it | US-006 | 2 | PATCH /tasks/{id}/status, api, spa, task | backend/app/routers/tasks.py, backend/app/schemas.py, backend/app/services.py, backend/tests/integration/test_us006_mark_complete_reopen.py, backend/tests/unit/test_services.py +6 more | 5389338 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-002 | Delete a task | US-007 | 2 | DELETE /tasks/{id}, api, spa, task | backend/app/routers/tasks.py, backend/app/schemas.py, backend/app/services.py, backend/tests/integration/test_us007_delete_task.py, backend/tests/unit/test_services.py +6 more | 0f97a8f | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-008 | EPIC-003 | View personal task list with due dates | US-008 | 3 | GET /tasks, api, spa, task | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-009 | EPIC-003 | Highlight due-soon and overdue tasks | US-009 | 3 | GET /tasks, spa, task | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-010 | EPIC-003 | Use the app in a mobile browser | US-010 | 4 | spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-011 | EPIC-004 | See an in-app reminder when a task is due | US-011, US-011-T1, US-011-T2, US-011-T3, US-011-T4 | 3 | GET /reminders, POST /reminders/{task_id}/dismiss, api, queue, spa, task, worker | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
<!-- sdlc:auto:end matrix -->
