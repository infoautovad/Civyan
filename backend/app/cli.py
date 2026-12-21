import argparse
import getpass
import sys
import warnings

from pydantic import TypeAdapter, ValidationError
from sqlalchemy import delete, select
from sqlalchemy.exc import SQLAlchemyError

from .db import begin_write, database_path, make_engine, make_sessions
from .models import Content, LoginSession, ROLES, User, now
from .schemas import ContentInput, Email
from .security import HASHER, audit


DEMO_CONTENT = (
    ContentInput(
        type="projects", slug="terrain-to-alignment", title="Terrain to alignment",
        summary="Concept study: compare illustrative road alignments against a fictional terrain model.",
        body="This conceptual exercise uses fictional terrain. It illustrates how a study could compare geometric alternatives and review the assumptions behind them. It is not a client engagement, a design for construction, or a verified outcome.",
        category="transportation", kind="concept", division="engineering", status="published", demo=True,
    ),
    ContentInput(
        type="projects", slug="integration-review-workbench", title="Integration review workbench",
        summary="Concept demonstration of a stand-alone API contract and migration review workflow.",
        body="This independent software concept uses synthetic records to illustrate contract checks, schema changes, and rollback planning. It is not a delivered client system or commercial product.",
        category="backend-api", kind="concept", division="software", status="published", demo=True,
    ),
    ContentInput(
        type="projects", slug="field-data-to-review", title="Field data to review",
        summary="Concept workflow combining synthetic field observations with map-based review.",
        body="A geospatial example illustrates coordinate checks, quality flags, and how observations could be traced back to collection metadata. All locations and data are fictional.",
        category="field-data", kind="concept", division="geospatial", status="published", demo=True,
    ),
    ContentInput(
        type="articles", slug="review-before-automation", title="Where to put engineering review in an automated workflow",
        summary="An illustrative editorial brief about traceability and review gates.",
        body="A review gate is most useful where a decision would be difficult to reverse. Preserve the inputs, the assumptions and the reason for the decision so that someone else can reproduce the review. This is general conceptual guidance, not a statement of client work.",
        category="workflow", kind="insight", division="engineering", status="published", demo=True,
    ),
    ContentInput(
        type="articles", slug="schema-changes-without-surprises", title="Schema changes without surprises",
        summary="A conceptual note on API compatibility checks and rehearsed recovery.",
        body="Use representative non-production data to test compatible changes, record the expected failure modes, and rehearse recovery before rolling out a breaking change. This note describes a general technique, not a shipped CIVYAN product.",
        category="software", kind="insight", division="software", status="published", demo=True,
    ),
)
DEMO_CAREER = ContentInput(
    type="careers", slug="local-preview-example-role", title="Demo only: local preview example role",
    summary="Fictional listing for testing local applications; CIVYAN is not recruiting for this role.",
    body="This is a fictional local preview record. Use synthetic applicant details only. Submitting here does not apply for any real vacancy.",
    category="preview", kind="demo", division="software", status="published", demo=True,
)


def seed(db, *, include_demo_career: bool = False) -> int:
    begin_write(db)
    count = 0
    for data in DEMO_CONTENT + ((DEMO_CAREER,) if include_demo_career else ()):
        if db.scalar(select(Content.id).where(Content.type == data.type, Content.slug == data.slug)) is None:
            db.add(Content(**data.model_dump(), published_at=now()))
            count += 1
    db.commit()
    return count


def read_password() -> str:
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        first = getpass.getpass("Password (12–128 characters): ")
        second = getpass.getpass("Confirm password: ")
    if first != second or not 12 <= len(first) <= 128 or not first.strip():
        raise ValueError("Passwords must match and contain 12–128 characters with at least one non-space character.")
    if any((ord(ch) < 32 and ch not in "\t\r\n") or ord(ch) == 127 for ch in first):
        raise ValueError("Password contains unsupported control characters.")
    return first


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Maintain the CIVYAN local database.")
    commands = parser.add_subparsers(dest="command", required=True)
    seed_parser = commands.add_parser("seed", help="Add conceptual preview content without overwriting existing entries.")
    seed_parser.add_argument("--demo-career", action="store_true", help="Include a fictional local-only vacancy.")
    create_parser = commands.add_parser("create-user", help="Create a local role account.")
    create_parser.add_argument("--email", required=True)
    create_parser.add_argument("--role", required=True, choices=ROLES)
    reset_parser = commands.add_parser("set-password", help="Change a local password and revoke its sessions.")
    reset_parser.add_argument("--email", required=True)
    args = parser.parse_args(argv)
    engine = make_engine(database_path())
    sessions = make_sessions(engine)
    try:
        if args.command == "seed":
            with sessions() as db:
                print(f"Added {seed(db, include_demo_career=args.demo_career)} conceptual preview entries.")
            return 0
        email = TypeAdapter(Email).validate_python(args.email.strip()).casefold()
        if len(email) > 254:
            raise ValueError("Email is too long.")
        password_hash = HASHER.hash(read_password())
        with sessions() as db:
            begin_write(db)
            user = db.scalar(select(User).where(User.email == email))
            if args.command == "set-password":
                if user is None:
                    raise ValueError("No account has that email.")
                user.password_hash = password_hash
                db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
                action = "user.password_changed"
            else:
                if user is not None:
                    raise ValueError("An account already uses that email.")
                user = User(email=email, role=args.role, password_hash=password_hash)
                db.add(user)
                db.flush()
                action = "user.created"
            audit(db, action, None, str(user.id))
            db.commit()
        print("Local account updated.")
        return 0
    except ValidationError:
        print("Enter a valid email address.", file=sys.stderr)
    except (getpass.GetPassWarning, EOFError, KeyboardInterrupt):
        print("Password entry requires an interactive terminal.", file=sys.stderr)
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
    except SQLAlchemyError:
        print("Local database operation failed. Confirm the database path and run Alembic upgrade head.", file=sys.stderr)
    finally:
        engine.dispose()
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
