# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-OVERVIEW · approved · source: architecture:summary

Approved v1 architecture for a lightweight single-owner todo web app on the approved stack, covering sign-in, task CRUD, a responsive dashboard, and in-app due-date reminders.

Single-owner app: React 19 SPA on its own origin, FastAPI 0.115 backend on a separate origin with token-authenticated REST endpoints, PostgreSQL 16 storing the one owner account/sessions/tasks, and a Redis-backed arq worker that periodically checks due dates. Owner signs in with email/password via server-side opaque-token sessions (no public sign-up); manages tasks (create/edit/complete/reopen/delete); sees due-soon/overdue highlighting and in-app reminder badges. Email reminders are explicitly out of scope for this version -- reminders are computed and shown in-app only, though the approved Redis queue still drives the always-on worker.

**Related:** ARCH-COMP-SPA, ARCH-COMP-API, ARCH-COMP-WORKER, ARCH-COMP-QUEUE, ARCH-COMP-DB

### ARCH-COMP-SPA · approved · source: architecture:components:spa

Task SPA is the React 19 single-page client for sign-in, task dashboard and task management.

Responsive single-page UI for sign-in, task dashboard, task create/edit/complete/delete, due-date pickers, due-soon/overdue highlighting and in-app reminder badges. Stores the opaque session token client-side and sends it as `Authorization: Bearer` on every API call.

**Related:** ARCH-PATH-LOGIN, ARCH-PATH-CRUD, ARCH-PATH-REMINDER

### ARCH-COMP-API · approved · source: architecture:components:api

Task API is the FastAPI 0.115 backend handling auth and task CRUD.

REST backend: validates login, issues and revokes opaque session tokens, enforces that only signed-in requests reach tasks, performs task CRUD, and serves the current due-reminder list.

**Related:** ARCH-PATH-LOGIN, ARCH-PATH-CRUD, ARCH-API-SURFACE

### ARCH-COMP-WORKER · approved · source: architecture:components:worker

Reminder Worker is an always-on arq background process that keeps due-date reminders current.

Built on FastAPI 0.115 stack running as a Python arq worker. Runs on a schedule via the Redis queue, scanning open tasks for arrived/overdue due dates so reminders stay current without the owner refreshing.

**Related:** ARCH-COMP-QUEUE, ARCH-PATH-REMINDER

### ARCH-COMP-QUEUE · approved · source: architecture:components:queue

Job Queue is the Redis 7 instance that schedules and dispatches the due-date-check job.

Redis (redis:7-alpine) holds the recurring scheduled due-date-check job and dispatches it to the Reminder Worker.

**Related:** ARCH-COMP-WORKER

### ARCH-COMP-DB · approved · source: architecture:components:db

PostgreSQL 16 is the durable store for the owner account, sessions and tasks.

Durable store for the single owner account (hashed password), active sessions, and all tasks with title, notes, due date and completed status.

**Related:** ARCH-DATA-MODEL

### ARCH-PATH-LOGIN · approved · source: architecture:critical_paths:Owner sign-in and session issue

Owner signs in with email/password; API issues an opaque server-side session token.

Owner submits email/password; API verifies against the hashed credential, creates a server-side session, and returns an opaque token in the response body. The SPA stores it and sends it as Bearer on later calls. Wrong credentials return a generic error that does not reveal which field was wrong.

**Related:** ARCH-COMP-SPA, ARCH-COMP-API, ARCH-COMP-DB

### ARCH-PATH-CRUD · approved · source: architecture:critical_paths:Authenticated task CRUD

Every task operation requires a valid Bearer session token scoped to the owner.

Every task call carries the Bearer token. API resolves the session, rejects missing/expired/revoked tokens, and only then reads or writes the owner's tasks. Title is required on create and edit.

**Related:** ARCH-COMP-SPA, ARCH-COMP-API, ARCH-COMP-DB, ARCH-API-SURFACE

### ARCH-PATH-REMINDER · approved · source: architecture:critical_paths:In-app due reminder refresh

A scheduled Redis-driven worker re-evaluates due dates; the SPA polls for live reminder badges.

The Redis queue triggers the worker on a schedule to re-evaluate open tasks against the current time. The SPA then reads the live reminder list on dashboard load and poll, showing badges for tasks that are due and not dismissed.

**Related:** ARCH-COMP-QUEUE, ARCH-COMP-WORKER, ARCH-COMP-SPA, ARCH-COMP-API

### ARCH-DATA-MODEL · approved · source: architecture:entities

Three entities back the app: owner, session and task.

owner: id, email, password_hash, created_at. session: id, owner_id, token_hash, created_at, expires_at, revoked_at. task: id, owner_id, title, notes, due_date, completed, reminder_dismissed_at, created_at, updated_at.

**Related:** ARCH-COMP-DB, ARCH-COMP-API

### ARCH-API-SURFACE · approved · source: architecture:endpoints

11 REST endpoints cover auth, task CRUD and in-app reminders.

POST /auth/login - verify owner email/password, issue opaque session token, generic error on failure. POST /auth/logout - revoke current session. GET /auth/me - return current owner identity if session valid, used to guard the dashboard route. GET /tasks - list owner's tasks with due dates and completed status. POST /tasks - create task, title required, notes/due date optional, defaults to not completed. GET /tasks/{id} - fetch single owned task. PUT /tasks/{id} - edit title/notes/due date, title required. PATCH /tasks/{id}/status - mark complete or reopen. DELETE /tasks/{id} - delete after client-side confirmation. GET /reminders - return open, non-dismissed tasks due or overdue. POST /reminders/{task_id}/dismiss - dismiss in-app reminder without completing the task.

**Related:** ARCH-COMP-API, ARCH-PATH-LOGIN, ARCH-PATH-CRUD, ARCH-PATH-REMINDER

### ARCH-NODE-SPA · approved · source: architecture:deployment_nodes:spa-host

SPA is deployed as static assets on S3 + CloudFront, on its own origin.

React 19 SPA (static) hosted on S3 + CloudFront, separate origin from the API.

**Related:** ARCH-COMP-SPA

### ARCH-NODE-API · approved · source: architecture:deployment_nodes:api-service

API runs on ECS Fargate under Python 3.12/Uvicorn, on its own origin.

FastAPI 0.115 service on ECS Fargate, Python 3.12 / Uvicorn, separate origin from the SPA.

**Related:** ARCH-COMP-API

### ARCH-NODE-WORKER · approved · source: architecture:deployment_nodes:worker-service

Reminder worker runs on ECS Fargate as a Python 3.12 arq process.

arq reminder worker deployed on ECS Fargate, Python 3.12.

**Related:** ARCH-COMP-WORKER

### ARCH-NODE-REDIS · approved · source: architecture:deployment_nodes:redis

Redis queue runs on ElastiCache or a container, Redis 7.

Redis queue (redis:7-alpine) on ElastiCache / container, Redis 7.

**Related:** ARCH-COMP-QUEUE

### ARCH-NODE-DB · approved · source: architecture:deployment_nodes:postgres

PostgreSQL 16 runs on RDS, encrypted at rest.

PostgreSQL 16 on RDS, encrypted at rest.

**Related:** ARCH-COMP-DB

### ARCH-TECH-FRONTEND · approved · source: architecture:technology_decisions:Frontend

React 19 chosen for the frontend over Vue and Svelte.

React 19 drives the responsive single-page dashboard with live task lists, due-date pickers and in-app reminder badges that update as tasks complete. It is the platform standard and reads the API origin from VITE_API_BASE_URL. Alternatives considered: Vue, Svelte.

**Related:** ARCH-COMP-SPA

### ARCH-TECH-BACKEND · approved · source: architecture:technology_decisions:Backend

FastAPI 0.115 chosen for the backend over Flask and Django.

FastAPI 0.115 covers the modest surface -- verify logins, issue/revoke opaque session tokens, CRUD tasks, and host the arq worker -- with little code and typed request/response models. Alternatives considered: Flask, Django.

**Related:** ARCH-COMP-API, ARCH-COMP-WORKER

### ARCH-TECH-DB · approved · source: architecture:technology_decisions:Database

PostgreSQL 16 chosen for the database over SQLite and MySQL.

PostgreSQL 16 durably stores the owner, sessions and tasks without data loss and handles one person's list for years; it also enforces the single-owner constraint and timestamp-based due/expiry queries. Alternatives considered: SQLite, MySQL.

**Related:** ARCH-COMP-DB

### ARCH-TECH-CLOUD · approved · source: architecture:technology_decisions:Cloud

AWS chosen as the cloud platform over Fly.io and Render.

AWS hosts the always-on API, worker, Redis and PostgreSQL so reminders fire and tasks are reachable from any mobile browser, with free/low tiers keeping this free, no-payments product cheap. Alternatives considered: Fly.io, Render.

**Related:** ARCH-NODE-SPA, ARCH-NODE-API, ARCH-NODE-WORKER, ARCH-NODE-REDIS, ARCH-NODE-DB
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| spa | Task SPA | React 19 | Responsive single-page UI for sign-in, task dashboard, task create/edit/complete/delete, due-date pickers, due-soon/overdue highlighting and in-app reminder badges. Stores the opaque session token and sends it as Authorization: Bearer on every call. | api |
| api | Task API | FastAPI 0.115 | REST backend: validates login, issues and revokes opaque session tokens, enforces that only signed-in requests reach tasks, CRUD for tasks, and serves the current due-reminder list. | db, queue |
| worker | Reminder Worker | FastAPI 0.115 (Python arq worker) | Always-on background worker that runs on a schedule via the Redis queue, scanning open tasks for arrived/overdue due dates so reminders stay current without the owner refreshing. | db, queue |
| queue | Job Queue | Redis (redis:7-alpine) | Holds the recurring scheduled due-date-check job and dispatches it to the worker. | — |
| db | PostgreSQL Database | PostgreSQL 16 | Durable store for the single owner account (hashed password), active sessions, and all tasks with title, notes, due date and completed status. | — |

```mermaid
graph TD
  c_spa["Task SPA"]
  c_api["Task API"]
  c_worker["Reminder Worker"]
  c_queue["Job Queue"]
  c_db["PostgreSQL Database"]
  c_spa --> c_api
  c_api --> c_db
  c_api --> c_queue
  c_worker --> c_db
  c_worker --> c_queue
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Owner sign-in and session issue

Owner submits email/password; API verifies against the hashed credential, creates a server-side session, and returns an opaque token in the body. The SPA stores it and sends it as Bearer on later calls. Wrong credentials return a generic error that does not reveal which field was wrong.

- **Components:** spa, api, db
- **Modules:** auth_router, auth_service, session_repository, password_hasher
- **Key functions:** login(email, password), verify_password(password, hash), create_session(owner_id), revoke_session(token)

```mermaid
sequenceDiagram
  participant U as SPA
  participant A as Task API
  participant D as PostgreSQL
  U->>A: POST /auth/login email, password
  A->>D: fetch owner by email
  D-->>A: owner row with password_hash
  A->>A: verify_password - generic error if mismatch
  A->>D: insert session token_hash, expires_at
  A-->>U: 200 opaque token in body
  U->>U: store token, send Bearer on next calls
```

### Authenticated task CRUD

Every task call carries the Bearer token. API resolves the session, rejects missing/expired/revoked tokens, and only then reads or writes the owner's tasks. Title is required on create and edit.

- **Components:** spa, api, db
- **Modules:** auth_dependency, tasks_router, tasks_service, task_repository
- **Key functions:** require_session(authorization), create_task(owner_id, payload), update_task(owner_id, task_id, payload), set_completed(owner_id, task_id, completed), delete_task(owner_id, task_id)

```mermaid
sequenceDiagram
  participant U as SPA
  participant A as Task API
  participant D as PostgreSQL
  U->>A: POST /tasks Bearer token, title, notes, due_date
  A->>D: lookup session by token_hash
  D-->>A: active session or none
  A->>A: reject if expired or revoked
  A->>A: validate title present
  A->>D: insert task completed=false
  A-->>U: 201 created task
```

### In-app due reminder refresh

The Redis queue triggers the worker on a schedule to re-evaluate open tasks against the current time. The SPA then reads the live reminder list on dashboard load and poll, showing badges for tasks that are due and not dismissed.

- **Components:** queue, worker, db, api, spa
- **Modules:** scheduler, reminder_worker, reminders_router, task_repository
- **Key functions:** schedule_due_check(), scan_due_tasks(now), list_due_reminders(owner_id, now), dismiss_reminder(owner_id, task_id)

```mermaid
sequenceDiagram
  participant Q as Redis Queue
  participant W as Reminder Worker
  participant D as PostgreSQL
  participant U as SPA
  participant A as Task API
  Q->>W: scheduled due-check job
  W->>D: select open tasks due_date <= now
  D-->>W: due tasks
  W->>D: mark due state current
  U->>A: GET /reminders Bearer token
  A->>D: open, not dismissed, due_date <= now
  D-->>A: due reminders
  A-->>U: 200 reminder list
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| spa-host | React 19 SPA (static) on S3 + CloudFront | Static assets, its own origin | CDN edge cache | dev |
| api-service | FastAPI 0.115 on ECS Fargate | Python 3.12 / Uvicorn, separate origin from the SPA | 1 task (single-user), can scale horizontally | dev |
| worker-service | arq reminder worker on ECS Fargate | Python 3.12 | 1 task | dev |
| redis | Redis queue (redis:7-alpine) on ElastiCache / container | Redis 7 | single node | dev |
| postgres | PostgreSQL 16 on RDS | PostgreSQL 16, encrypted at rest | single instance (db.t-class), free/low tier | dev |

| Source | Target | Protocol |
|---|---|---|
| spa-host | api-service | HTTPS (Bearer token) |
| api-service | postgres | TLS/PostgreSQL |
| api-service | redis | TLS/Redis |
| worker-service | redis | TLS/Redis |
| worker-service | postgres | TLS/PostgreSQL |

```mermaid
graph LR
  n_spa_host["spa-host<br/>React 19 SPA (static) on S3 + CloudFront"]
  n_api_service["api-service<br/>FastAPI 0.115 on ECS Fargate"]
  n_worker_service["worker-service<br/>arq reminder worker on ECS Fargate"]
  n_redis["redis<br/>Redis queue (redis:7-alpine) on ElastiCache / container"]
  n_postgres["postgres<br/>PostgreSQL 16 on RDS"]
  n_spa_host -->|"HTTPS (Bearer token)"| n_api_service
  n_api_service -->|"TLS/PostgreSQL"| n_postgres
  n_api_service -->|"TLS/Redis"| n_redis
  n_worker_service -->|"TLS/Redis"| n_redis
  n_worker_service -->|"TLS/PostgreSQL"| n_postgres
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
