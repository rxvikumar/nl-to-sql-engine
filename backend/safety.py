"""
safety.py — SQL mutation safety checker.

This is a key security layer between the LLM output and the database.
NEVER trust LLM-generated SQL blindly. This module enforces that only
SELECT statements are executed against the database.

Three complementary checks are applied (belt-and-suspenders):

  1. BLOCKED_KEYWORDS check — case-insensitive scan for known mutation
     keywords. Applied AFTER stripping string literals and comments, so that
     legitimate queries like WHERE name LIKE 'DROP%' are not falsely blocked.

  2. SELECT-only prefix check — after stripping whitespace/comments, the
     statement must begin with SELECT. This is the primary structural guard.

  3. Multi-statement check — rejects SQL that contains a semicolon followed
     by non-whitespace content. This stops multi-statement injection attacks
     like: SELECT * FROM customers; DROP TABLE customers
     where both statements are smuggled as a single string.
"""

import re

# ---------------------------------------------------------------------------
# Constant: keywords that indicate a write/structural operation.
# Keeping these as a named constant makes the list easy to audit and extend.
# ---------------------------------------------------------------------------
BLOCKED_KEYWORDS = [
    "INSERT",
    "UPDATE",
    "DELETE",
    "DROP",
    "ALTER",
    "TRUNCATE",
    "CREATE",
]


def _strip_sql_comments(sql: str) -> str:
    """Remove SQL line comments (-- ...) and block comments (/* ... */)."""
    # Remove block comments
    sql = re.sub(r"/\*.*?\*/", " ", sql, flags=re.DOTALL)
    # Remove line comments
    sql = re.sub(r"--[^\n]*", " ", sql)
    return sql


def _strip_string_literals(sql: str) -> str:
    """
    Remove single-quoted string literals from SQL before keyword scanning.

    This prevents false positives like:
        WHERE product_name LIKE 'DROP%'   ← safe, but 'DROP' is in a string
        WHERE status = 'deleted'          ← safe, 'delete' is in a string

    We replace each 'quoted string' with a placeholder so that keyword
    scanning operates only on SQL structure, not on user-provided data values.

    Note: This handles standard single-quoted strings. It does NOT handle
    escaped quotes within strings (''). For an LLM-generated SELECT-only
    context, this is sufficient — the SELECT-prefix check and read-only
    connection provide additional safety backstops.
    """
    return re.sub(r"'[^']*'", "''", sql)


def is_safe_sql(sql: str) -> tuple[bool, str]:
    """
    Validate that the provided SQL string is a safe, read-only SELECT query.

    Returns:
        (True, "")           — if the SQL is safe to execute
        (False, reason_str)  — if the SQL should be blocked, with the reason

    Security checks performed (in order):
        1. Empty / whitespace-only string → blocked
        2. Strip comments and string literals, then check for BLOCKED_KEYWORDs
        3. Multi-statement injection: semicolon followed by more SQL → blocked
        4. Does not start with SELECT (after comment stripping) → blocked
    """
    if not sql or not sql.strip():
        return False, "Generated SQL was empty."

    # Build a "structural" version of the SQL with comments and string values
    # removed — this is what we scan for dangerous keywords.
    structural = _strip_string_literals(_strip_sql_comments(sql)).strip()

    # Also need comment-stripped version (with strings intact) for prefix check
    cleaned = _strip_sql_comments(sql).strip()

    # --- Check 1: Blocked keyword scan (whole-word, case-insensitive) -------
    # Scan the STRUCTURAL version (comments + string literals removed) so that
    # values like WHERE name LIKE 'DROP%' don't cause false positives.
    for keyword in BLOCKED_KEYWORDS:
        pattern = rf"\b{keyword}\b"
        if re.search(pattern, structural, re.IGNORECASE):
            return False, f"Only read queries are permitted (blocked keyword: {keyword})."

    # --- Check 2: Multi-statement injection ---------------------------------
    # Reject if there is a semicolon with non-whitespace content after it.
    # This catches: SELECT 1; DROP TABLE x
    if re.search(r";\s*\S", structural):
        return False, "Only read queries are permitted (multi-statement SQL detected)."

    # --- Check 3: Must start with SELECT ------------------------------------
    first_token = cleaned.split()[0].upper() if cleaned.split() else ""
    if first_token != "SELECT":
        return False, "Only SELECT statements are permitted."

    return True, ""
