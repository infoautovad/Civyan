import io
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from sqlalchemy import func, select, text, update
from sqlalchemy.exc import IntegrityError

from app.cli import main as cli_main, seed
from app.db import BACKEND_DIR, begin_write, make_engine, make_sessions
from app.main import create_app
from app.models import Attachment, AuditEvent, LoginSession, Submission, SubmissionStatusEvent, User, now
from app.security import COOKIE, HASHER, token_digest


BASE = "http://127.0.0.1:8000"
API = "/api/v1"
PASSWORD = "  Local test 42!  "
INQUIRY = {"name": "Test Person", "email": "Person@example.com", "consent": True}


@pytest.fixture(scope="session")
def password_hash():
    return HASHER.hash(PASSWORD)


def migrate(path, *, target="head", downgrade=False):
    engine = make_engine(path)
    with engine.connect() as connection:
        cfg = Config(BACKEND_DIR / "alembic.ini")
        cfg.attributes["connection"] = connection
        method = command.downgrade if downgrade else command.upgrade
        method(cfg, target)
    engine.dispose()


@pytest.fixture
def client(tmp_path, password_hash):
    path = tmp_path / "civyan.sqlite3"
    migrate(path)
    app = create_app(path)
    with TestClient(app, base_url=BASE) as instance:
        with app.state.sessions() as db:
            begin_write(db)
            for role in ("admin", "editor", "recruiter", "inquiries"):
                db.add(User(role=role, email=f"{role}@civyan.com", password_hash=password_hash))
            db.commit()
        yield instance


def sign_in(client, role="admin"):
    client.cookies.clear()
    result = client.post(f"{API}/auth/login", json={"email": f"{role.upper()}@civyan.com", "password": PASSWORD})
    assert result.status_code == 200, result.text
    identity = result.json()
    assert identity["role"] == role
    return {"X-CSRF-Token": identity["csrf"]}, result


def content(kind="projects", status="published", slug="test-record"):
    return {
        "type": kind, "slug": slug, "title": "Design and review", "summary": "One conceptual example",
        "body": "Public body", "category": "preview", "kind": "concept", "division": "engineering",
        "status": status, "demo": True,
    }


def create_record(client, headers, **options):
    result = client.post(f"{API}/admin/content", json=content(**options), headers=headers)
    assert result.status_code == 201, result.text
    return result.json()


def test_migration_health_pragmas_and_explicit_seed(tmp_path):
    path = tmp_path / "empty.sqlite3"
    with TestClient(create_app(path), base_url=BASE) as instance:
        assert instance.get("/health").json() == {"status": "ok"}
        assert instance.get("/ready").status_code == 503
    migrate(path)
    with TestClient(create_app(path), base_url=BASE) as instance:
        assert instance.get("/ready").json() == {"status": "ready"}
        assert instance.get(f"{API}/projects").json() == {"items": []}
        with instance.app.state.sessions() as db:
            assert db.scalar(text("PRAGMA foreign_keys")) == 1
            assert db.scalar(text("PRAGMA journal_mode")) == "wal"
            assert db.scalar(text("PRAGMA busy_timeout")) == 5000
        with instance.app.state.sessions() as db:
            assert seed(db) == 5
        with instance.app.state.sessions() as db:
            assert seed(db) == 0
        assert all(item["demo"] for item in instance.get(f"{API}/projects").json()["items"])
        assert len(instance.get(f"{API}/articles").json()["items"]) == 2
        assert instance.get(f"{API}/careers").json() == {"items": []}
        with instance.app.state.sessions() as db:
            assert seed(db, include_demo_career=True) == 1
        assert len(instance.get(f"{API}/careers").json()["items"]) == 1
    migrate(path, target="base", downgrade=True)
    migrate(path)
    with TestClient(create_app(path), base_url=BASE) as instance:
        assert instance.get("/ready").status_code == 200
        assert instance.get(f"{API}/projects").json() == {"items": []}


def test_authentication_cookie_csrf_revocation_and_audit(client):
    assert client.get(f"{API}/admin/dashboard").status_code == 401
    assert client.post(f"{API}/auth/login", json={"email": "unknown@example.com", "password": "no"}).status_code == 401
    headers, response = sign_in(client)
    cookie = response.headers["set-cookie"]
    assert all(value in cookie for value in ("HttpOnly", "SameSite=strict", "Path=/api/v1", "Max-Age=28800"))
    assert response.headers["cache-control"] == "no-store"
    token = client.cookies.get(COOKIE)
    with client.app.state.sessions() as db:
        row = db.scalar(select(LoginSession))
        assert row.token_digest == token_digest(token)
        assert row.token_digest not in (token, headers["X-CSRF-Token"])
        assert db.scalar(select(User.password_hash).where(User.role == "admin")).startswith("$argon2id$")
    assert client.get(f"{API}/auth/me").json() == response.json()
    assert client.post(f"{API}/admin/content", json=content()).status_code == 403
    assert client.post(f"{API}/auth/logout", headers={"X-CSRF-Token": "incorrect"}).status_code == 403
    assert client.post(f"{API}/auth/logout", headers=headers).status_code == 204
    assert client.get(f"{API}/auth/me", headers={"Cookie": f"{COOKIE}={token}"}).status_code == 401
    sign_in(client)
    with client.app.state.sessions() as db:
        begin_write(db)
        db.execute(update(LoginSession).values(expires_at=now() - timedelta(seconds=1)))
        db.commit()
        events = db.scalars(select(AuditEvent.action)).all()
        assert {"login.succeeded", "login.failed", "logout"} <= set(events)
    assert client.get(f"{API}/auth/me").status_code == 401


def test_catalog_lifecycle_filtering_and_role_scope(client):
    headers, _ = sign_in(client, "editor")
    item = create_record(client, headers, status="draft")
    assert client.get(f"{API}/projects/{item['slug']}").status_code == 404
    assert client.get(f"{API}/projects").json() == {"items": []}
    assert client.get(f"{API}/admin/content").json()["items"][0]["status"] == "draft"
    assert client.get(f"{API}/admin/submissions").status_code == 403
    assert client.post(f"{API}/admin/content", json=content("careers"), headers=headers).status_code == 403
    url = f"{API}/admin/content/{item['id']}"
    assert client.put(url, json=content(), headers=headers).status_code == 200
    public = client.get(f"{API}/projects/{item['slug']}").json()
    assert set(public) == {"id", "slug", "title", "summary", "body", "category", "kind", "division", "status", "demo"}
    assert client.get(f"{API}/projects", params={"q": "dEsIgN", "kind": "concept"}).json()["items"] == [public]
    assert client.get(f"{API}/search", params={"q": "%"}).json() == {"items": []}
    assert client.get(f"{API}/search", params={"q": "body"}).json()["items"][0]["type"] == "projects"
    assert client.get(f"{API}/projects", params={"limit": 101}).status_code == 422
    assert client.post(f"{API}/admin/content", json=content(), headers=headers).status_code == 409
    assert client.put(url, json=content("articles"), headers=headers).status_code == 409
    article = create_record(client, headers, kind="articles")
    edited = content("articles") | {"title": "Updated article"}
    assert client.put(f"{API}/admin/content/{article['id']}", json=edited, headers=headers).status_code == 200
    assert client.get(f"{API}/articles/test-record").json()["title"] == "Updated article"
    assert client.put(url, json=content(status="archived"), headers=headers).status_code == 200
    assert client.get(f"{API}/projects/{item['slug']}").status_code == 404
    recruiter, _ = sign_in(client, "recruiter")
    assert client.get(f"{API}/admin/content").json() == {"items": []}
    assert client.get(f"{API}/admin/content?type=projects").status_code == 403
    assert client.put(url, json=content(), headers=recruiter).status_code == 404
    create_record(client, recruiter, kind="careers")
    assert client.get(f"{API}/careers/test-record").status_code == 200
    metrics = client.get(f"{API}/admin/dashboard").json()
    assert metrics["careers"] == 1 and "projects" not in metrics


def test_intake_validation_duplicate_suppression_and_status(client):
    contact = f"{API}/contact"
    result = client.post(contact, json=INQUIRY | {"consent": "true", "message": "secret test phrase"})
    assert result.status_code == 422 and "secret test phrase" not in result.text
    assert client.post(contact, json=INQUIRY | {"consent": False}).status_code == 422
    assert client.post(contact, json=INQUIRY | {"unexpected": True}).status_code == 422
    assert client.post(contact, json=INQUIRY | {"message": "a" * 4001}).status_code == 422
    assert client.post(contact, json=INQUIRY | {"message": "a" * 100000}).status_code == 413
    assert client.post(contact, json=INQUIRY, headers={"Origin": "https://example.com"}).status_code == 403
    result = client.post(contact, json=INQUIRY, headers={"Origin": "http://127.0.0.1:5173"})
    assert result.status_code == 201 and set(result.json()) == {"reference"}
    assert client.post(contact, json=INQUIRY | {"email": "person@example.com"}).json() == result.json()
    project = f"{API}/project-inquiries"
    assert client.post(project, json=INQUIRY | {"timeline": "Undecided", "budget": "Not yet set"}).status_code == 201
    talent = f"{API}/talent-network"
    assert client.post(talent, json=INQUIRY | {"portfolio": "javascript:alert(1)"}).status_code == 422
    assert client.post(talent, json=INQUIRY | {"experience": "e" * 2000, "portfolio": "https://example.com"}).status_code == 201
    news = f"{API}/newsletter"
    newsletter = client.post(news, json={"email": INQUIRY["email"], "consent": True})
    assert newsletter.status_code == 201
    assert client.post(news, json=INQUIRY).json() == newsletter.json()
    inquiries, _ = sign_in(client, "inquiries")
    assert client.get(f"{API}/admin/content").status_code == 403
    queue = client.get(f"{API}/admin/submissions").json()["items"]
    assert {row["type"] for row in queue} == {"contact", "project-inquiries", "newsletter"}
    item = next(row for row in queue if row["type"] == "contact")
    assert item["created_at"].endswith("Z") and item["status"] == "new"
    assert item["reference"] == result.json()["reference"]
    url = f"{API}/admin/submissions/{item['id']}"
    assert client.patch(url, json={"status": "in_review"}).status_code == 403
    assert client.patch(url, json={"status": "in_review"}, headers=inquiries).json()["status"] == "in_review"
    assert client.patch(url, json={"status": "in_review"}, headers=inquiries).status_code == 200
    assert client.get(f"{API}/admin/submissions?status=in_review").json()["items"][0]["id"] == item["id"]
    assert client.get(f"{API}/admin/dashboard").json() == {"submissions": 3, "newSubmissions": 2}
    recruiter, _ = sign_in(client, "recruiter")
    assert client.patch(url, json={"status": "archived"}, headers=recruiter).status_code == 404
    assert {r["type"] for r in client.get(f"{API}/admin/submissions").json()["items"]} == {"talent-network"}
    with client.app.state.sessions() as db:
        assert db.scalar(select(func.count()).select_from(Submission)) == 4
        assert db.scalar(select(func.count()).select_from(SubmissionStatusEvent)) == 1
        assert db.get(Submission, item["id"]).consent_at.utcoffset() == timedelta(0)


def test_application_private_pdf_and_closed_jobs(client):
    recruiter, _ = sign_in(client, "recruiter")
    job = create_record(client, recruiter, kind="careers", status="draft")
    application = INQUIRY | {"jobSlug": job["slug"]}
    endpoint = f"{API}/job-applications"
    assert client.post(endpoint, json=application).status_code == 404
    assert client.put(f"{API}/admin/content/{job['id']}", json=content("careers"), headers=recruiter).status_code == 200
    assert client.post(endpoint, json=application).status_code == 201
    multipart = application | {"consent": "true"}
    invalid = client.post(endpoint, data=multipart, files={"resume": ("resume.pdf", b"not a PDF", "application/pdf")})
    assert invalid.status_code == 422
    large = client.post(endpoint, data=multipart, files={"resume": ("resume.pdf", b"x" * (2097152 + 1), "application/pdf")})
    assert large.status_code == 413
    pdf = io.BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    writer.write(pdf)
    payload = pdf.getvalue()
    response = client.post(endpoint, data=multipart, files={"resume": ("confidential-name.pdf", payload, "application/pdf")})
    assert response.status_code == 201, response.text
    queue = client.get(f"{API}/admin/submissions").json()["items"]
    assert len(queue) == 2
    ref = response.json()["reference"]
    item = next(row for row in queue if row["reference"] == ref)
    assert item["payload"]["consent"] is True and "confidential-name" not in str(item)
    download = f"{API}/admin/attachments/{item['attachment_id']}"
    file = client.get(download)
    assert file.content == payload
    assert file.headers["content-disposition"] == 'attachment; filename="resume.pdf"'
    assert file.headers["cache-control"] == "no-store"
    sign_in(client, "inquiries")
    assert client.get(download).status_code == 404
    sign_in(client, "editor")
    assert client.get(download).status_code == 403
    client.cookies.clear()
    assert client.get(download).status_code == 401
    recruiter, _ = sign_in(client, "recruiter")
    assert client.put(
        f"{API}/admin/content/{job['id']}", json=content("careers", status="archived"), headers=recruiter,
    ).status_code == 200
    assert client.post(endpoint, json=application | {"email": "another@example.com"}).status_code == 404
    with client.app.state.sessions() as db:
        assert db.scalar(select(func.count()).select_from(Attachment)) == 1
        assert db.execute(text("PRAGMA foreign_key_check")).all() == []


def test_simultaneous_duplicates_are_one_receipt(client):
    def submit(_):
        response = client.post(f"{API}/contact", json=INQUIRY)
        assert response.status_code == 201, response.text
        return response.json()["reference"]

    with ThreadPoolExecutor(max_workers=6) as pool:
        refs = set(pool.map(submit, range(6)))
    assert len(refs) == 1
    with client.app.state.sessions() as db:
        assert db.scalar(select(func.count()).select_from(Submission)) == 1


def test_malformed_and_chunked_payloads_and_login_rate_limit(client):
    attempts = [client.post(
        f"{API}/auth/login", json={"email": "admin@civyan.com", "password": "incorrect"},
    ).status_code for _ in range(11)]
    assert attempts == [401] * 10 + [429]
    malformed = client.post(f"{API}/contact", content=b"{not-json", headers={"content-type": "application/json"})
    assert malformed.status_code == 422
    chunks = iter([b"a" * 55000, b"b" * 55000])
    oversized = client.post(f"{API}/contact", content=chunks, headers={"content-type": "application/json"})
    assert oversized.status_code == 413
    assert client.post(f"{API}/contact", content=b"one=two").status_code == 415
    assert client.get("/health", headers={"Host": "not-local.example"}).status_code == 400


def test_database_constraints_apply_to_non_api_writes(tmp_path):
    path = tmp_path / "rules.sqlite3"
    migrate(path)
    engine = make_engine(path)
    try:
        with make_sessions(engine)() as db:
            begin_write(db)
            with pytest.raises(IntegrityError):
                db.execute(text("INSERT INTO attachments VALUES ('storage-id', 12345, X'01')"))
    finally:
        engine.dispose()


def test_cli_creates_account_and_password_change_revokes_session(tmp_path, monkeypatch):
    database = tmp_path / "cli.sqlite3"
    migrate(database)
    monkeypatch.setenv("CIVYAN_DB_PATH", str(database))
    monkeypatch.setattr("app.cli.getpass.getpass", lambda _prompt: PASSWORD)
    assert cli_main(["create-user", "--email", "Admin@civyan.com", "--role", "admin"]) == 0
    with TestClient(create_app(database), base_url=BASE) as instance:
        sign_in(instance)
        assert instance.get(f"{API}/auth/me").status_code == 200
        monkeypatch.setattr("app.cli.getpass.getpass", lambda _prompt: "Replacement password")
        assert cli_main(["set-password", "--email", "admin@civyan.com"]) == 0
        assert instance.get(f"{API}/auth/me").status_code == 401
        credentials = {"email": "admin@civyan.com", "password": PASSWORD}
        assert instance.post(f"{API}/auth/login", json=credentials).status_code == 401
        credentials["password"] = "Replacement password"
        assert instance.post(f"{API}/auth/login", json=credentials).status_code == 200
