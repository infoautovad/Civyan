"""Make and verify a local SQLite snapshot without copying WAL sidecars."""

import argparse
import os
import sqlite3
from contextlib import closing
from pathlib import Path

from .db import database_path


def verify(connection: sqlite3.Connection) -> None:
    if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise ValueError("SQLite integrity check failed.")
    if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
        raise ValueError("SQLite foreign key check failed.")


def snapshot(source: Path, destination: Path) -> None:
    source_uri = source.resolve(strict=True).as_uri() + "?mode=ro"
    # Reserve the destination exclusively and retain the owner's directory permissions.
    os.close(os.open(destination, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
    try:
        with closing(sqlite3.connect(source_uri, uri=True)) as src:
            with closing(sqlite3.connect(destination)) as dst:
                src.backup(dst)
                verify(dst)
    except BaseException:
        destination.unlink(missing_ok=True)
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="New backup file in an existing private directory.")
    args = parser.parse_args()
    try:
        snapshot(database_path(), args.destination)
    except (OSError, sqlite3.Error, ValueError) as exc:
        parser.exit(1, f"Could not create SQLite backup: {exc}\n")
    print("Local database snapshot created and verified.")


if __name__ == "__main__":
    main()
