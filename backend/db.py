"""SQLite access layer for FieldVision. Plain sqlite3, no ORM."""
import sqlite3
from pathlib import Path

DATA_DIR = Path.home() / "fieldvision" / "data"
DB_PATH = DATA_DIR / "fieldvision.db"
SCHEMA_PATH = Path(__file__).parent / "schema.sql"


def get_db() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db() -> None:
    conn = get_db()
    try:
        conn.executescript(SCHEMA_PATH.read_text())
        conn.commit()
    finally:
        conn.close()


def fetch_one(query: str, params: tuple = ()) -> dict | None:
    conn = get_db()
    try:
        row = conn.execute(query, params).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def fetch_all(query: str, params: tuple = ()) -> list[dict]:
    conn = get_db()
    try:
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def execute(query: str, params: tuple = ()) -> dict:
    """Run a write query. Returns {"lastrowid": int, "rowcount": int}."""
    conn = get_db()
    try:
        cur = conn.execute(query, params)
        conn.commit()
        return {"lastrowid": cur.lastrowid, "rowcount": cur.rowcount}
    finally:
        conn.close()
