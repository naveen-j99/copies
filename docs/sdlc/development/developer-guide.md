# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `3da5978` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
copies is a generated todo app consisting of two independently run applications in one repo. The frontend (frontend/) is an approved Vite + React 19 SPA that renders its screens against seeded sample data, using TypeScript, Tailwind CSS, React Router, React Hook Form/Zod, and a typed API client generated from the backend's OpenAPI document. The backend (backend/) is a FastAPI 0.115 service backed by SQLAlchemy 2.0 models and Alembic migrations; it currently implements only health, auth (login/me/logout, session-based) and a read-only tasks listing endpoint, with every other endpoint from the approved API spec present as a typed stub. SQLite is the default local database (no server required), while PostgreSQL 16 is used for backend tests and in deployment; docker-compose also provisions Postgres and Redis for local infrastructure.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for Vite 6 / React 19 frontend tooling)
- Python 3.12
- pip
- Docker and Docker Compose (for local PostgreSQL and Redis via docker-compose.yml)
- PostgreSQL 16 (required to run backend tests; see TESTING.md)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Copy .env.example to .env and fill in values as needed (e.g. DATABASE_URL, ALLOWED_ORIGINS, SESSION_IDLE_TIMEOUT_MINUTES).
3. (Optional) Start local Postgres/Redis: docker-compose up -d
4. cd backend && pip install -r requirements.txt
5. Run the backend: uvicorn app.main:app --reload (this applies Alembic migrations and seeds initial users on startup)
6. In a separate shell: cd frontend && npm install
7. Run the frontend: npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `uvicorn app.main:app --reload` | Starts the FastAPI service from backend/, running Alembic migrations and seeding users on startup. |
| frontend dev | `npm run dev` | Starts the Vite dev server for the React SPA from frontend/. |
| frontend build | `npm run build` | Bundles the frontend app with Vite (does not typecheck). |
| frontend preview | `npm run preview` | Serves the production build locally. |
| infra up | `docker-compose up -d` | Starts local PostgreSQL 16 and Redis 7 containers defined in docker-compose.yml. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI schema and regenerates the frontend's typed API client/types. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/app` | FastAPI application: entrypoint (main.py), DB engine/session (database.py), models, schemas, auth logic, services, routers/ (auth, tasks). |
| `backend/alembic` | Alembic migration environment and versioned migration scripts for the database schema. |
| `backend/tests` | Pytest unit and integration tests, including auth and task sign-in acceptance tests. |
| `backend/scripts` | Utility scripts: exporting the OpenAPI schema and a smoke-test script. |
| `frontend/src` | React application source: screens, reusable UI blocks, lib utilities, and the generated API client. |
| `frontend/src/screens` | One module per approved screen (SignIn, Tasks, TaskDetail). |
| `frontend/src/blocks` | Shared composed UI building blocks (forms, tables, lists, theme) used to build screens. |
| `frontend/src/api` | Generated OpenAPI client and schema types, plus the typed fetch client (client.ts). |
| `frontend/e2e` | Playwright end-to-end acceptance tests and support fixtures. |
| `.devcontainer` | Dev container configuration for a consistent local development environment. |
| `.quorq` | Platform metadata files (handoff and project-start records) used by the Quorq SDLC platform. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend request/response models inherit from ApiModel (app/api_model.py), which serializes fields as camelCase JSON regardless of their snake_case Python names.
- One FastAPI router per architecture component (backend/app/routers/), with one route per endpoint from the approved API spec.
- Unimplemented endpoints are generated as typed stubs returning StubResponse rather than failing, so the app starts and its OpenAPI document stays complete.
- Database schema changes go through Alembic migrations (backend/alembic/versions/); models never use create_all.
- Backend session/auth logic (hashing, token issuance, current_user/current_session dependencies) is centralized in app/auth.py and reused across routers.
- Frontend screens are organized one module per approved screen under src/screens/, built from the shared block/UI vocabulary in src/blocks and src/lib/ui.tsx.
- Frontend never calls fetch directly; all backend calls go through the generated typed client in src/api/client.ts.
- Linting/formatting: backend uses ruff (ruff.toml); frontend uses ESLint (eslint.config.js) and Prettier (.prettierrc).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests; requires PostgreSQL (see TESTING.md) and writes a JUnit report to reports/junit/pytest.xml. |
| backend lint | `ruff check .` | Lints the backend Python code. |
| backend format check | `ruff format .` | Formats/checks formatting of backend Python code. |
| frontend unit tests | `npm run test` | Runs Vitest component tests under src/, with coverage and a JUnit report. |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e; builds/serves the app locally unless E2E_BASE_URL is set. |
| frontend e2e browser install | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs before running e2e tests. |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app; this is the gate the platform runs during development. |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit to catch type errors not caught by lint or build. |
| frontend format check | `npm run format:check` | Checks Prettier formatting without writing changes. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend tests fail or error about a missing database. | Backend tests require PostgreSQL, not the default SQLite; start it (e.g. via docker-compose up -d) and set DATABASE_URL accordingly, per TESTING.md. |
| Frontend requests are blocked by CORS. | Set ALLOWED_ORIGINS in the backend environment to include the frontend's origin; in development, the backend already allows http://localhost:5173 and http://127.0.0.1:5173 by default. |
| Signed-in session unexpectedly requires sign-in again. | Sessions expire after SESSION_IDLE_TIMEOUT_MINUTES (default 30) of inactivity, or immediately after POST /auth/logout; sign in again to get a new session token. |
| npm run build succeeds but the app fails type checks later. | npm run build does not typecheck; run npm run typecheck separately and fix reported errors before relying on the build for deployment. |
| App fails to start with an error about alembic.ini being missing. | Ensure alembic.ini and the alembic/ directory are present beside backend/app (the Dockerfile copies both into the image); the app runs 'alembic upgrade head' on startup and requires them. |
<!-- sdlc:auto:end troubleshooting -->
