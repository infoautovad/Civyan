# CIVYAN local backend

Python 3.14, FastAPI, Pydantic, SQLAlchemy 2.0, SQLite, Alembic and Uvicorn. Run these PowerShell commands from `backend/`:

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e '.[test]'
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.cli seed
.\.venv\Scripts\python.exe -m app.cli create-user --email admin@example.com --role admin
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

`seed` is optional and idempotent. It inserts explicitly conceptual projects and example articles; it never creates an account, changes existing content, or implies client work. There are no seeded vacancies by default. To exercise applications locally, run `.\.venv\Scripts\python.exe -m app.cli seed --demo-career` and use fictional details on the labeled demo vacancy. Startup runs neither migrations nor seed. There is no default password. Account creation and `app.cli set-password --email admin@example.com` prompt without echo; password changes revoke all sessions for that account.

The database defaults to `backend/data/civyan.sqlite3`. Set `$env:CIVYAN_DB_PATH` to an absolute path before running any migration, CLI command or server if using a different database. Keep the database and any copies private; it contains submissions and optional resumes. `/health` confirms the process is up. `/ready` returns 503 until the expected migration is applied. Use the same hostname for the frontend and all browser requests. The Vite proxy targets `http://127.0.0.1:8000` and forwards `/api` without rewriting. The browser does not need CORS or any token in web storage. OpenAPI docs are at `http://127.0.0.1:8000/docs`.

## API contract

All endpoints below are relative to `/api/v1`.

- `GET /projects`, `/articles`, `/careers` return `{items: [...]}`; `GET /{collection}/{slug}` returns one item or 404. Items expose `id`, `slug`, `title`, `summary`, `body`, `category`, `kind`, `division`, `status`, `demo`. Only `published` rows are returned. Optional parameters: `q`, `category`, `kind`, `division`, `limit` (1–100, default 50), `offset` (0–10,000). `GET /search?q=...` searches across published content and also returns each item's `type`. SQLite's built-in case-insensitive search is ASCII case-insensitive; no locale-specific Unicode folding is assumed. Treat content as plain text or render Markdown without raw HTML.
- Public forms use `POST /contact`, `/project-inquiries`, `/job-applications`, `/talent-network`, `/newsletter`. Send JSON with `email` and boolean `consent: true`. `name` is required except for newsletter, where it is optional. Contact accepts `phone`, `country`, `company`, `division`, `service`, `subject`, `message`; project inquiry also accepts `timeline`, `budget`. Job and talent accept `phone`, `country`, `division`, `experience`, `linkedin`, `portfolio`, `message`. Job applications require `jobSlug` for a published career; archiving or drafting that listing closes it to new applications.
- The attachment option is **`POST /job-applications` only**. Send `multipart/form-data` with the same canonical field names as flat text fields, `consent` as lowercase text `true`, and at most one optional `resume` file (`.pdf`, `application/pdf`, up to 2 MiB). JSON remains supported for applications without a file. Accepted PDFs must parse as unencrypted PDFs with 1–200 pages. The original filename is discarded. Files are stored atomically with the application in a private SQLite table; they are not public assets. Inspection is a structural check, not malware scanning.
- Accepted forms return `201 {"reference":"CIV-…"}` only after a successful commit. Exact normalized retries return the same reference; newsletter retries are keyed by normalized email. No email is sent. Requests have a 96 KiB JSON/overhead limit; application multipart requests allow an additional 2 MiB for the file.
- `POST /auth/login` takes `{email,password}`. It and `GET /auth/me` return `{email,role,csrf}`. Use the HttpOnly, SameSite=Strict cookie automatically sent by the browser. `POST /auth/logout` takes no body, requires `X-CSRF-Token` set to the current identity's `csrf`, and returns 204. All admin mutations require the same header. The cookie expires after eight hours. `CIVYAN_SECURE_COOKIE=1` sets its Secure flag if testing with HTTPS; leave it unset for loopback HTTP.
- `GET /admin/dashboard` returns a flat record of role-scoped counts. `GET /admin/content` returns `{items}`; each adds `type` (`projects`, `articles`, `careers`) to the public content shape. `POST /admin/content` creates a record; `PUT /admin/content/{id}` replaces editable fields. Send `{type,title,slug,summary,body,category,kind,division,status,demo}`. Status is `draft`, `published`, or `archived`; content cannot move between types. Slugs must be lowercase hyphen-separated letters/digits, unique within a type. Get the edit list for drafts and previews.
- `GET /admin/submissions` returns `{items:[{id,reference,type,status,created_at,payload,attachment_id}]}`. `attachment_id` is an opaque string or `null`. `PATCH /admin/submissions/{id}` accepts `{status}` (`new`, `in_review`, `resolved`, `archived`). `GET /admin/attachments/{id}` downloads the PDF as `resume.pdf` for an authorized account. Both admin lists accept `limit` and `offset`; content can be filtered by `type` and submissions by `status`.

`admin` can access all operational and editorial areas; `editor` handles projects and articles only; `recruiter` handles careers, job applications, talent registrations, and their attachments; `inquiries` handles contact messages, project inquiries, and newsletters. Dashboard counts follow the same scopes. Accounts are managed only via the local CLI. The rate limiter is process-local (10 login attempts and 30 intake attempts per minute per peer). Behind Vite the peer is shared; do not enable forwarded-IP trust to work around that. Run one loopback worker for this preview.

## Verification and recovery

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m alembic check
```

Downgrading this initial migration drops all CIVYAN tables. To back up an active database, use SQLite's online backup API; do not copy only the main file in WAL mode. Because resumes are stored in the database, that backup captures them alongside their records. Restore to a new path and check `PRAGMA integrity_check` and `PRAGMA foreign_key_check` before replacing a live database. This local preview does not implement email delivery, public password recovery, MFA, malware scanning, or automated retention.
