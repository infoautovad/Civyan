# CIVYAN

Designing the World. Coding the Future.

CIVYAN's local corporate-site preview brings civil engineering, geospatial intelligence, independent software services and research together. It does not require a cloud account, containers, GitHub, Terraform or deployment configuration.

## Run on Windows

Install Node.js 24 LTS and Python 3.14. Open two PowerShell terminals at the project root. If the preview is already running, open [the website](http://127.0.0.1:5173/) without starting another copy.

**Terminal 1 — FastAPI and SQLite**

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e '.[test]'
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.cli seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

The seed command is optional. It adds explicitly labeled examples, not clients or actual vacancies. [Readiness](http://127.0.0.1:8000/ready) should report `ready`; [OpenAPI](http://127.0.0.1:8000/docs) is available on loopback.

**Terminal 2 — Vue and Vuetify**

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Vite proxies `/api` to FastAPI. Use the same hostname across visits so the theme and session use the expected origin. Press `Ctrl+C` in each terminal when finished.

### Try the local workflows

- **Browse:** open the Services and Technology menus, filter technical briefs, change the corridor layers and switch themes.
- **Send a test inquiry:** use fictional information in Contact or Start a Project. A receipt means the record was saved locally; no email is sent.
- **Manage content:** in a backend terminal, run `.\.venv\Scripts\python.exe -m app.cli create-user --email admin@example.com --role admin`. Choose a password at the interactive prompt. Then open [Admin](http://127.0.0.1:5173/admin) and sign in. There are no default credentials.
- **Test recruitment:** run `.\.venv\Scripts\python.exe -m app.cli seed --demo-career` from `backend/` to add an explicitly fictional vacancy, then open Careers. You can attach a synthetic PDF of up to 2 MiB. Only an authorized recruiter or admin can download it.
- **Back up the local database:** from `backend/`, run `.\.venv\Scripts\python.exe -m app.backup 'data\civyan-backup.sqlite3'`. This takes an online SQLite snapshot, verifies it and refuses to overwrite an existing backup. Keep snapshots private; they include form records and any resumes. To inspect a restore, stop the API and use a copy of the snapshot at a new path via `CIVYAN_DB_PATH` before replacing anything.

## Implementation and documentation

- [Phase 1 plan](docs/architecture.md): requirements, sitemap, user journeys, design direction, local architecture, security and the conceptual AWS boundary.
- [Logical data model](docs/database.md): ERD, implementation boundaries, migration and recovery.
- [Verification report](docs/verification.md): local checks, open gaps and launch readiness.
- [Backend runbook](backend/README.md): exact Python versions and dependencies in [pyproject.toml](backend/pyproject.toml), CLI, API routes, local roles and backup procedure.
- [Frontend manifest](frontend/package.json) and lockfile: tested Vue 3.5.47, Vuetify 3.13.8, Vite 8.4.4, TypeScript 6.0.3 and Vue Router 4.6.5. TypeScript 6 is used with the `vue-tsc` JavaScript compiler API; TypeScript 7 is not assumed to be a transparent replacement.
- Pinia 4.1.1 owns the shared theme preference. Only that preference is saved to local storage; admin credentials and session tokens are not stored in Pinia or persisted by the frontend.

## Verify

From `backend/`: `.\.venv\Scripts\python.exe -m pytest -q` and `.\.venv\Scripts\python.exe -m alembic check`.

From `frontend/`: `npm.cmd run lint` checks Vue and TypeScript with ESLint; `npm.cmd run format:check` checks Prettier formatting, and `npm.cmd run format` applies it. Also run `npm.cmd test`, `npm.cmd run build`, and `npm.cmd audit`. For browser tests, run `npx.cmd playwright install chromium firefox webkit` once, then `npm.cmd run e2e`. The browser suite builds the site and starts separate test services on ports 5174 and 8011 with a disposable SQLite database. It does not write to the normal preview database.

## Publish on GitHub Pages

Follow the [GitHub Pages runbook](docs/github-pages.md) to publish the repository and connect your domain. The Pages version does not include the local API, database, submissions, or administration. Approved pages on `www.civyan.com` are eligible for search indexing; local previews and the default GitHub Pages URL remain `noindex`.

Thank You
