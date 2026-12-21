"""Disposable integration-test server. Never touches the normal preview database."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn
from alembic import command
from alembic.config import Config

from app.cli import seed
from app.db import BACKEND_DIR, make_engine, make_sessions
from app.main import create_app
from app.models import User
from app.security import HASHER


def main() -> None:
    password = os.environ["CIVYAN_E2E_PASSWORD"]
    with TemporaryDirectory(prefix="civyan-e2e-") as directory:
        db_path = Path(directory) / "preview.sqlite3"
        engine = make_engine(db_path)
        try:
            with engine.connect() as connection:
                config = Config(BACKEND_DIR / "alembic.ini")
                config.attributes["connection"] = connection
                command.upgrade(config, "head")
            with make_sessions(engine)() as session:
                seed(session, include_demo_career=True)
                for role in ("admin", "editor"):
                    session.add(User(email=f"{role}@example.com", role=role, password_hash=HASHER.hash(password)))
                session.commit()
        finally:
            engine.dispose()
        uvicorn.run(create_app(db_path), host="127.0.0.1", port=8011, proxy_headers=False)


if __name__ == "__main__":
    main()
