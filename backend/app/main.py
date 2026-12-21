import secrets
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from starlette.datastructures import Headers, MutableHeaders
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import admin, catalog, intake, security
from .db import SCHEMA_REVISION, database_path, make_engine, make_sessions


API_PREFIX = "/api/v1"
LOOPBACK_HOSTS = ("127.0.0.1", "localhost")
ORIGINS = {f"http://{host}:{port}" for host in LOOPBACK_HOSTS for port in (5173, 5174, 8000)}


class APIBoundary:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith(f"{API_PREFIX}/"):
            await self.app(scope, receive, send)
            return

        async def send_private(message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers["Cache-Control"] = "no-store"
                headers["X-Content-Type-Options"] = "nosniff"
                headers["Referrer-Policy"] = "no-referrer"
            await send(message)

        async def reject(status: int, detail: str):
            await JSONResponse({"detail": detail}, status_code=status)(scope, receive, send_private)

        if scope["method"] in {"POST", "PUT", "PATCH", "DELETE"}:
            headers = Headers(scope=scope)
            origin = headers.get("origin")
            host_origin = f'{scope["scheme"]}://{headers.get("host", "")}'
            if headers.get("sec-fetch-site") == "cross-site" or (
                origin is not None and origin not in ORIGINS and origin != host_origin
            ):
                await reject(403, "Invalid request origin")
                return

            path = scope["path"].rstrip("/")
            media_type = headers.get("content-type", "").split(";", 1)[0].strip().lower()
            multipart = path == f"{API_PREFIX}/job-applications" and media_type == "multipart/form-data"
            if not multipart and path != f"{API_PREFIX}/auth/logout" and media_type != "application/json":
                await reject(415, "Use application/json")
                return
            limit = intake.MAX_MULTIPART_BYTES if multipart else intake.MAX_JSON_BYTES
            length = headers.get("content-length")
            if length is not None:
                try:
                    declared = int(length)
                    if declared < 0:
                        raise ValueError
                except ValueError:
                    await reject(400, "Invalid Content-Length")
                    return
                if declared > limit:
                    await reject(413, "Request body is too large")
                    return

            body = bytearray()
            while True:
                chunk = await receive()
                if chunk["type"] == "http.disconnect":
                    return
                if len(body) + len(chunk["body"]) > limit:
                    await reject(413, "Request body is too large")
                    return
                body.extend(chunk["body"])
                if not chunk.get("more_body", False):
                    break

            replayed = False

            async def replay():
                nonlocal replayed
                if replayed:
                    return await receive()
                replayed = True
                return {"type": "http.request", "body": bytes(body), "more_body": False}

            await self.app(scope, replay, send_private)
            return

        await self.app(scope, receive, send_private)


def create_app(path: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = make_engine(path if path is not None else database_path())
        app.state.sessions = make_sessions(engine)
        app.state.rate = security.RateLimiter()
        app.state.dummy_password_hash = security.HASHER.hash(secrets.token_urlsafe(32))
        try:
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="CIVYAN Local API", version="1", lifespan=lifespan)
    app.add_middleware(APIBoundary)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=list(LOOPBACK_HOSTS))

    @app.exception_handler(RequestValidationError)
    async def invalid_input(_request: Request, exc: RequestValidationError):
        # Never echo credential values, private form values, or raw validation context.
        return JSONResponse({
            "detail": [{"loc": error["loc"], "type": error["type"], "msg": "Invalid or missing value"} for error in exc.errors()],
        }, status_code=422)

    @app.exception_handler(OperationalError)
    async def database_unavailable(_request: Request, exc: OperationalError):
        code = getattr(exc.orig, "sqlite_errorcode", 0) & 0xFF
        busy = code in {sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED}
        return JSONResponse(
            {"detail": "Database is temporarily busy" if busy else "Database unavailable"},
            status_code=503, headers={"Retry-After": "1"} if busy else None,
        )

    @app.get("/health", tags=["runtime"])
    def health():
        return {"status": "ok"}

    @app.get("/ready", tags=["runtime"])
    def ready(request: Request):
        try:
            with request.app.state.sessions() as db:
                version = db.scalar(text("SELECT version_num FROM alembic_version"))
                if version == SCHEMA_REVISION:
                    return {"status": "ready"}
        except SQLAlchemyError:
            pass
        return JSONResponse({"status": "not_ready"}, status_code=503)

    for router in (catalog.ROUTER, intake.ROUTER, security.ROUTER, admin.ROUTER):
        app.include_router(router, prefix=API_PREFIX)
    return app


app = create_app()
