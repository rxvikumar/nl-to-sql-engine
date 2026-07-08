"""
database.py — SQLite connection management.

Opens the database in READ-ONLY mode at the connection level via URI syntax.
This is a defense-in-depth measure: even if the safety check were bypassed,
SQLite itself would reject any write operation at the driver level.

For the SEED script only, a separate writable connection is used.
"""

import sqlite3
from pathlib import Path

# Absolute path to the SQLite database file
DB_PATH = Path(__file__).parent / "ecommerce.db"


def get_readonly_connection() -> sqlite3.Connection:
    """
    Return a read-only SQLite connection using the URI interface.
    uri=True + ?mode=ro means SQLite refuses any INSERT/UPDATE/DELETE/DROP
    at the C-library level — not just at the application layer.
    """
    uri = f"file:{DB_PATH}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    conn.row_factory = sqlite3.Row  # rows behave like dicts
    return conn


def get_writable_connection() -> sqlite3.Connection:
    """
    Return a writable connection — used ONLY by the seed script.
    Application code must never call this.
    """
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")
    return conn
