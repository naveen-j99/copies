# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `f2a2e2a` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
copies is a generated todo app consisting of two independent apps in one repo: a Vite + React 19 single-page frontend containing the approved, designed screens (currently running on seeded/sample data rather than wired to the backend), and a FastAPI 0.115 backend service with SQLAlchemy models, Alembic migrations, and routers for auth, tasks and reminders. The backend defaults to a local SQLite file for easy local startup but targets PostgreSQL 16 in deployment and for its test suite; a docker-compose.yml also provisions Postgres and Redis for local infrastructure. The frontend talks to the backend through a generated OpenAPI client (openapi-fetch + openapi-typescript) regenerated from the backend's OpenAPI document.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for npm/Vite/React 19 tooling)
- Python 3.12 (matches backend/Dockerfile base image)
- pip
- PostgreSQL 16 (required for backend pytest run and the approved deployment target; see TESTING.md)
- Docker and Docker Compose (optional, to run db/redis-queue via docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Copy .env.example to .env and fill in any required values (e.g. DATABASE_URL, SESSION_IDLE_TIMEOUT_MINUTES, ALLOWED_ORIGINS) rather than relying on code defaults in production.
3. cd frontend && npm install
4. cd backend && pip install -r requirements.txt
5. (Optional) docker-compose up -d to start Postgres and Redis locally.
6. Start the backend: cd backend && uvicorn app.main:app --reload (runs Alembic migrations and seeds users on startup).
7. Start the frontend: cd frontend && npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| frontend dev | `npm run dev` | Starts the Vite dev server for the React SPA (run from frontend/). |
| frontend build | `npm run build` | Bundles the frontend app; does not typecheck. |
| frontend preview | `npm run preview` | Serves the production build locally. |
| backend dev | `uvicorn app.main:app --reload` | Runs the FastAPI app (run from backend/), applying migrations and seeding users on startup. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI document and regenerates the typed frontend API client (frontend/src/api/schema.ts). |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `frontend/` | React 19 + Vite SPA: approved screens, UI/icon/brand libraries, generated API client. |
| `frontend/src/screens` | One module per approved screen (SignIn, Tasks, TaskDetail). |
| `frontend/src/blocks` | Reusable composed UI building blocks (forms, lists, tables, page layouts). |
| `frontend/src/api` | Generated OpenAPI client and schema (client.ts, schema.ts, openapi.json) — not hand-edited. |
| `frontend/src/lib` | API base URL/session-token handling, UI primitives, icons, brand tokens, navigation helpers. |
| `frontend/e2e` | Playwright acceptance test specs and support fixtures. |
| `backend/` | FastAPI service: app code, migrations, tests, scripts. |
| `backend/app` | Application code: main.py entrypoint, models.py, schemas.py, auth.py, services.py, database.py, errors.py, seed.py, routers/. |
| `backend/app/routers` | One router per architecture component owning endpoints: auth.py, tasks.py, reminders.py. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts (the source of the DB schema). |
| `backend/tests` | Unit and integration tests, organized by user story (US-00x). |
| `backend/scripts` | export_openapi.py (feeds gen:api) and smoke.py utility scripts. |
| `.devcontainer/` | Dev container configuration. |
| `.quorq/` | Quorq platform metadata for this generated project. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- One FastAPI router per architecture component that owns endpoints (auth, tasks, reminders), included in app/main.py.
- All request/response models subclass ApiModel (app/api_model.py) so JSON fields are camelCase while Python code stays snake_case.
- Database schema is managed exclusively through Alembic migrations (alembic/versions/); SQLAlchemy's create_all is not used, and the app runs migrations on startup (app/main.py prepare_database).
- Authentication is a bearer session token issued by POST /auth/login and checked via FastAPI dependencies (current_user, current_session) in app/auth.py; invalid/missing/expired/revoked sessions all return the same generic 401.
- Shared HTTP error shapes are centralized in app/errors.py (e.g. NOT_SIGNED_IN, TASK_NOT_FOUND, TITLE_REQUIRED) and reused across routers.
- Frontend screens live one-per-file under src/screens and are composed from shared blocks/lib primitives (ui.tsx, icons.tsx, brand.ts/index.css tokens).
- The frontend API client (src/api/client.ts, schema.ts) is generated from the backend OpenAPI spec via npm run gen:api and should not be hand-edited.
- Coverage and JUnit test reports are written to fixed folders (reports/junit/..., coverage/) for the platform's dashboard, not ad hoc locations.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| frontend unit tests | `npm test` | Runs Vitest component tests located beside the components they cover. |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit (not run as part of npm run build). |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app. |
| frontend format check | `npm run format:check` | Checks Prettier formatting without writing changes. |
| frontend e2e install | `npm run test:e2e:install` | Installs the Playwright Chromium browser. |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright acceptance specs from e2e/; builds/serves the app locally unless E2E_BASE_URL is set. |
| backend tests | `pytest` | Runs backend unit and integration tests; requires a PostgreSQL database (see TESTING.md). |
| backend lint | `ruff check .` | Lints the backend Python code. |
| backend format | `ruff format .` | Formats the backend Python code. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| pytest fails to connect to a database when run from backend/ | Backend tests require PostgreSQL, not the SQLite default used for local dev; point DATABASE_URL at a running Postgres instance (see TESTING.md and docker-compose.yml's db service) before running pytest. |
| Frontend calls to the backend are blocked by CORS | Set the ALLOWED_ORIGINS environment variable (comma-separated) on the backend to include the frontend's origin; otherwise only http://localhost:5173 and http://127.0.0.1:5173 are allowed by default. |
| Backend fails to start with an error about alembic.ini being missing | Ensure alembic.ini and the alembic/ directory are present beside backend/app (they are copied into the Docker image); the app refuses to start without them since it runs migrations on startup. |
| npm run build succeeds but the app fails type checks | npm run build does not run tsc; run npm run typecheck separately to catch type errors before deploying. |
| Frontend screens show seeded/sample data instead of real backend data | This is expected per README.md: the approved screens were generated against seeded data, and wiring a given screen to the real backend endpoints is a separate task, not yet done. |
<!-- sdlc:auto:end troubleshooting -->
