import hashlib
import hmac
import os
import secrets
import threading
import time
from dataclasses import dataclass
from datetime import timedelta

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .db import begin_write
from .models import AuditEvent, LoginSession, User, now
from .schemas import Identity, Login


COOKIE = "civyan_session"
SESSION_AGE = 8 * 60 * 60
HASHER = PasswordHasher()
ROUTER = APIRouter(prefix="/auth", tags=["auth"])

CONTENT_ACCESS = {
    "admin": ("projects", "articles", "careers"),
    "editor": ("projects", "articles"),
    "recruiter": ("careers",),
}
SUBMISSION_ACCESS = {
    "admin": ("contact", "project-inquiries", "newsletter", "job-applications", "talent-network"),
    "inquiries": ("contact", "project-inquiries", "newsletter"),
    "recruiter": ("job-applications", "talent-network"),
}


def verify_password(encoded: str, password: str) -> bool:
    try:
        return HASHER.verify(encoded, password)
    except (InvalidHashError, VerificationError):
        return False


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def csrf_for(token: str) -> str:
    return token_digest("civyan-csrf:" + token)


@dataclass(frozen=True)
class Principal:
    user: User
    token: str

    def identity(self) -> Identity:
        return Identity(email=self.user.email, role=self.user.role, csrf=csrf_for(self.token))


def authenticate(db: Session, request: Request, *, write: bool = False) -> Principal:
    token = request.cookies.get(COOKIE, "")
    if len(token) != 43 or not token.isascii():
        raise HTTPException(401, "Authentication required")
    user = db.scalar(
        select(User)
        .join(LoginSession, LoginSession.user_id == User.id)
        .where(LoginSession.token_digest == token_digest(token), LoginSession.expires_at > now(), User.active)
    )
    if user is None:
        raise HTTPException(401, "Authentication required")
    if write and not hmac.compare_digest(
        request.headers.get("X-CSRF-Token", "").encode(), csrf_for(token).encode()
    ):
        raise HTTPException(403, "Invalid CSRF token")
    return Principal(user, token)


def audit(db: Session, action: str, actor: int | None, target: str | None = None) -> None:
    db.add(AuditEvent(action=action, actor_id=actor, target=target))


class RateLimiter:
    """Bounded, process-local fixed windows; never trust a request's forwarded-IP headers."""

    def __init__(self) -> None:
        self.buckets: dict[tuple[str, str], tuple[float, int]] = {}
        self.lock = threading.Lock()

    def check(self, request: Request, scope: str, limit: int, window: int = 60) -> None:
        peer = request.client.host if request.client else "unknown"
        key = (scope, peer)
        stamp = time.monotonic()
        with self.lock:
            if len(self.buckets) >= 1024:
                self.buckets = {
                    existing: bucket for existing, bucket in self.buckets.items() if stamp < bucket[0]
                }
            if key not in self.buckets and len(self.buckets) >= 1024:
                raise HTTPException(429, "Too many requests", headers={"Retry-After": str(window)})
            end, count = self.buckets.get(key, (0.0, 0))
            if stamp >= end:
                end, count = stamp + window, 0
            if count >= limit:
                raise HTTPException(429, "Too many requests", headers={"Retry-After": str(max(1, int(end - stamp + 1)))})
            self.buckets[key] = (end, count + 1)


@ROUTER.post("/login")
def login(data: Login, request: Request, response: Response) -> Identity:
    state = request.app.state
    state.rate.check(request, "login", 10)
    email = data.email.casefold()
    with state.sessions() as db:
        candidate = db.scalar(select(User).where(User.email == email, User.active))
        candidate_id = candidate.id if candidate else None
        encoded = candidate.password_hash if candidate else state.dummy_password_hash
    verified = verify_password(encoded, data.password)
    replacement_hash = HASHER.hash(data.password) if verified and candidate_id and HASHER.check_needs_rehash(encoded) else None
    with state.sessions() as db:
        begin_write(db)
        account = db.get(User, candidate_id) if candidate_id is not None else None
        if not verified or account is None or not account.active or account.password_hash != encoded:
            audit(db, "login.failed", account.id if account else None)
            db.commit()
            raise HTTPException(401, "Invalid email or password")
        if replacement_hash is not None:
            account.password_hash = replacement_hash
        token = secrets.token_urlsafe(32)
        db.execute(delete(LoginSession).where(LoginSession.expires_at <= now()))
        old = request.cookies.get(COOKIE, "")
        if len(old) == 43 and old.isascii():
            db.execute(delete(LoginSession).where(LoginSession.token_digest == token_digest(old)))
        db.add(LoginSession(
            token_digest=token_digest(token), user_id=account.id, expires_at=now() + timedelta(seconds=SESSION_AGE),
        ))
        audit(db, "login.succeeded", account.id)
        db.commit()
        identity = Principal(account, token).identity()
    response.set_cookie(
        COOKIE, token, max_age=SESSION_AGE, path="/api/v1", httponly=True, samesite="strict",
        secure=os.getenv("CIVYAN_SECURE_COOKIE") == "1",
    )
    return identity


@ROUTER.get("/me")
def me(request: Request) -> Identity:
    with request.app.state.sessions() as db:
        return authenticate(db, request).identity()


@ROUTER.post("/logout", status_code=204)
def logout(request: Request, response: Response) -> None:
    with request.app.state.sessions() as db:
        begin_write(db)
        principal = authenticate(db, request, write=True)
        db.execute(delete(LoginSession).where(LoginSession.token_digest == token_digest(principal.token)))
        audit(db, "logout", principal.user.id)
        db.commit()
    response.delete_cookie(
        COOKIE, path="/api/v1", httponly=True, samesite="strict",
        secure=os.getenv("CIVYAN_SECURE_COOKIE") == "1",
    )
