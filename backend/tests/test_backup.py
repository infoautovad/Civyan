import sqlite3
from contextlib import closing

import pytest

from app.backup import snapshot


def test_snapshot_recovers_committed_wal_data_without_overwriting(tmp_path):
    source = tmp_path / "source.sqlite3"
    destination = tmp_path / "backup.sqlite3"
    with closing(sqlite3.connect(source)) as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("CREATE TABLE sample (body TEXT NOT NULL)")
        db.execute("INSERT INTO sample (body) VALUES (?)", ("private test data",))
        db.commit()
        assert source.with_suffix(".sqlite3-wal").is_file()
        snapshot(source, destination)
        db.execute("UPDATE sample SET body = 'changed after snapshot'")
        db.commit()
        with pytest.raises(FileExistsError):
            snapshot(source, destination)

    with closing(sqlite3.connect(destination)) as restored:
        assert restored.execute("SELECT body FROM sample").fetchone() == ("private test data",)
