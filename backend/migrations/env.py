from alembic import context

from app.db import database_path, make_engine
from app.models import Base, UTCDateTime


def render_item(kind, item, _context):
    if kind == "type" and isinstance(item, UTCDateTime):
        return "sa.DateTime()"
    return False


def migrate(connection):
    context.configure(
        connection=connection, target_metadata=Base.metadata,
        render_as_batch=True, render_item=render_item, transactional_ddl=True,
    )
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    context.configure(
        dialect_name="sqlite", target_metadata=Base.metadata, literal_binds=True, transactional_ddl=True,
    )
    with context.begin_transaction():
        context.run_migrations()
elif (provided := context.config.attributes.get("connection")) is not None:
    migrate(provided)
else:
    engine = make_engine(database_path())
    try:
        with engine.connect() as connection:
            migrate(connection)
    finally:
        engine.dispose()
