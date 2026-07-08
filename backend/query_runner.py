"""
query_runner.py — SQL execution against the SQLite database.

This module is the only place where SQL is actually executed.
It uses the read-only database connection (see database.py) as an additional
layer of protection beyond the safety.py keyword checks.
"""

import sqlite3
from typing import Any
from database import get_readonly_connection


class QueryExecutionError(Exception):
    """Raised when the SQL is syntactically valid but references non-existent objects."""
    pass


def execute_query(sql: str) -> dict[str, Any]:
    """
    Execute a validated SELECT query against the SQLite database.

    Args:
        sql: A pre-validated SELECT statement (safety checks already passed).

    Returns:
        dict with:
            "columns"   ([str])     — list of column names from the result set
            "rows"      ([[Any]])   — list of rows, each row is a list of values
            "row_count" (int)       — number of rows returned

    Raises:
        QueryExecutionError: If SQLite throws an OperationalError, typically
            because a table or column referenced in the SQL doesn't exist.
            The caller (main.py) catches this and returns a user-friendly message.
    """
    conn = get_readonly_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql)

        # cursor.description contains column metadata after execute()
        if cursor.description is None:
            # This shouldn't happen for a SELECT, but handle it gracefully
            return {"columns": [], "rows": [], "row_count": 0}

        columns = [desc[0] for desc in cursor.description]
        raw_rows = cursor.fetchall()

        # Convert sqlite3.Row objects to plain lists for JSON serialization
        rows = [list(row) for row in raw_rows]

        return {
            "columns": columns,
            "rows": rows,
            "row_count": len(rows),
        }

    except sqlite3.OperationalError as e:
        # OperationalError is the exception SQLite raises when a table/column
        # doesn't exist, e.g.: "no such table: xyz" or "no such column: abc"
        raise QueryExecutionError(str(e)) from e

    finally:
        conn.close()
