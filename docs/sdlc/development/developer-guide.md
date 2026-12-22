# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `de7aa5c` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
copies is a generated todo app scaffolded by the Quorq AI SDLC platform, split into two independently runnable parts in one repo. The frontend (`frontend/`) is a Vite + React 19 single-page app built from an approved screen design; it currently renders against seeded sample data rather than live API calls. The backend (`backend/`) is a FastAPI 0.115 service with SQLAlchemy models and Alembic migrations; since no backend architecture was approved yet, it ships only a health check and a JWT-based auth stub (login/me), with every other route scaffolded as a typed 'not implemented' placeholder. The backend defaults to a local SQLite file for zero-setup development, and docker-compose provides PostgreSQL 16 and Redis for a fuller local environment.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for the frontend, Vite 6 / React 19 tooling)
- Python 3.12 (matches backend/Dockerfile)
- pip
- Docker and Docker Compose (optional, for docker-compose.yml: Postgres 16 + Redis)
- PostgreSQL 16 (required for running backend tests, per TESTING.md)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Copy .env.example to .env and fill in required values (file present at repo root; exact variables not included in the reviewed files).
3. Frontend: cd frontend && npm install
4. Backend: cd backend && pip install -r requirements.txt
5. (Optional) From the repo root, run docker-compose up -d to start PostgreSQL and Redis if you want to point DATABASE_URL at Postgres instead of the default SQLite file.
6. Start the backend (it runs Alembic migrations and seeding automatically on startup via its lifespan handler) and then start the frontend dev server.
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| backend dev | `cd backend && uvicorn app.main:app --reload` | Starts the FastAPI app; on startup it runs Alembic migrations against DATABASE_URL (SQLite by default) and seeds initial users. |
| frontend build | `cd frontend && npm run build` | Bundles the frontend with Vite (does not typecheck). |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally. |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI schema and regenerates frontend/src/api/schema.ts via openapi-typescript. |
| infra up | `docker-compose up -d` | Starts PostgreSQL 16 and Redis containers defined in docker-compose.yml. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `frontend/` | Vite + React SPA built from the approved screen design; runs on seeded sample data. |
| `frontend/src` | Application source: blocks (UI building blocks), lib (api/navigate/ui/icons helpers), api client, entry point. |
| `frontend/e2e` | Playwright acceptance tests and support fixtures (e.g. admin helper). |
| `backend/` | FastAPI service: models, schemas, routers, auth, migrations; currently only health and auth endpoints are implemented, others are stubs. |
| `backend/app` | Application package: main.py (entrypoint/lifespan), database.py, models.py, schemas.py, auth.py, services.py, seed.py, routers/. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts (alembic/versions/). |
| `backend/tests` | Pytest suite: unit/ and integration/ tests (e.g. auth, health). |
| `backend/scripts` | Utility scripts: export_openapi.py (used by npm run gen:api) and smoke.py. |
| `.devcontainer/` | Dev container configuration for a consistent local environment. |
| `.quorq/` | Platform metadata (handoff.json) used by the Quorq SDLC tooling. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Pydantic request/response models inherit from a shared ApiModel so JSON is emitted in camelCase (backend/app/api_model.py, used throughout backend/app/schemas.py).
- Backend routes are organized one router per approved architecture component (backend/app/routers/), included into the FastAPI app in main.py.
- Unimplemented routes return a typed StubResponse placeholder rather than failing, so the API stays startable and its OpenAPI document complete.
- Database schema changes go through Alembic migrations in backend/alembic/versions/, never SQLAlchemy create_all.
- Backend startup (FastAPI lifespan) prepares the database (migrations) and seeds initial data before serving traffic, rather than at import time.
- Backend code style is enforced by ruff (backend/ruff.toml); frontend style by ESLint (frontend/eslint.config.js) and Prettier (frontend/.prettierrc).
- Frontend component tests live beside the components they test and run under Vitest with jsdom; Playwright specs live separately under frontend/e2e.
- Frontend API calls go exclusively through the generated client in src/api/client.ts (from src/api/schema.ts), not ad hoc fetch calls.
- Session auth token is stored in localStorage (frontend/src/lib/api.ts) and sent as a bearer token on API calls, alongside a shared project-id bearer baked in at build time.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests under src/, with coverage and a JUnit report written to reports/junit/vitest.xml. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the frontend app; this is the gate the platform runs during development. |
| frontend e2e | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e; builds/serves the app and boots the backend locally unless E2E_BASE_URL is set. Run npm run test:e2e:install first to fetch Chromium. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit; not run as part of the build. |
| backend tests | `cd backend && pytest` | Runs the pytest suite (tests/unit, tests/integration) with a JUnit report at reports/junit/pytest.xml; requires PostgreSQL (see TESTING.md). |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code with ruff. |
| backend format check | `cd backend && ruff format .` | Formats backend Python code with ruff. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an error about alembic.ini being missing. | Run the app from the backend/ directory (or ensure alembic.ini and alembic/ sit beside app/); the Dockerfile copies both into the image for the same reason. |
| pytest run from backend/tests fails to import the app module. | Run pytest from the backend/ directory so pytest.ini's pythonpath = . is honored, or rely on the configured testpaths/addopts as-is. |
| Backend tests fail or behave unexpectedly against the default SQLite database. | Point DATABASE_URL at a PostgreSQL 16 instance (e.g. via docker-compose up -d) before running pytest, per TESTING.md. |
| Frontend calls to the backend are blocked by the browser (CORS). | Set ALLOWED_ORIGINS on the backend to the frontend's origin (comma-separated for multiple); in local dev the backend already allows http://localhost:5173 and http://127.0.0.1:5173 by default. |
| npm run test:e2e fails to launch a browser. | Run npm run test:e2e:install first to fetch the Chromium build Playwright needs. |
| npm run build succeeds but the app has type errors. | npm run build does not typecheck; run npm run typecheck (tsc --noEmit) separately to catch issues before shipping. |
<!-- sdlc:auto:end troubleshooting -->
