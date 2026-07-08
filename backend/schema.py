"""
schema.py — Database schema introspection.

Builds a human-readable schema string that is injected into the LLM prompt.
This is the "schema-grounded generation" technique: instead of letting the
model guess column names, we feed it the actual schema so it can generate
accurate SQL.

The output format is DDL-style (CREATE TABLE ...) because LLMs trained on
code and SQL have seen this format billions of times and respond well to it.
"""

import sqlite3
from database import get_readonly_connection


def build_schema_string() -> str:
    """
    Introspect the live SQLite database and return a DDL-style schema string.

    Example output:
        Table: customers
          - id INTEGER (PRIMARY KEY)
          - name TEXT
          - email TEXT
          - city TEXT
          - signup_date TEXT

        Table: products
          ...
    """
    conn = get_readonly_connection()
    try:
        cursor = conn.cursor()

        # Get all user-created tables (exclude SQLite internal tables)
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        )
        tables = [row[0] for row in cursor.fetchall()]

        schema_parts = []
        for table in tables:
            cursor.execute(f"PRAGMA table_info({table})")
            columns = cursor.fetchall()

            col_lines = []
            for col in columns:
                col_id, col_name, col_type, not_null, default, is_pk = col
                pk_note = " (PRIMARY KEY)" if is_pk else ""
                col_lines.append(f"  - {col_name} {col_type}{pk_note}")

            # Also fetch foreign key info
            cursor.execute(f"PRAGMA foreign_key_list({table})")
            fks = cursor.fetchall()
            fk_notes = []
            for fk in fks:
                fk_notes.append(f"  - FOREIGN KEY ({fk[3]}) REFERENCES {fk[2]}({fk[4]})")

            block = f"Table: {table}\n" + "\n".join(col_lines)
            if fk_notes:
                block += "\n" + "\n".join(fk_notes)
            schema_parts.append(block)

        return "\n\n".join(schema_parts)
    finally:
        conn.close()
