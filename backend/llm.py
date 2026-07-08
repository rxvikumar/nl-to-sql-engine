"""
llm.py — LLM integration for natural language → SQL generation.

generate_sql_from_nl() is the single integration point.
Replace this file's implementation at any time — the function contract
(args and return shape) is the only thing main.py depends on.

Returns:
    dict with keys:
        "sql"       (str | None) — a valid SQLite SELECT, or None if the
                                   model couldn't / wouldn't generate one
        "reasoning" (str)        — explanation of what the query does, or
                                   why sql is None

When sql is None the caller (main.py) must NOT attempt execution — it
should return a 400 with {"error": reasoning_text} to the client.
"""

import os
import json
from dotenv import load_dotenv
from anthropic import Anthropic

# Load ANTHROPIC_API_KEY from backend/.env (if present)
load_dotenv()

client = Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

SYSTEM_PROMPT_TEMPLATE = """You are a SQL generation engine for a read-only query interface.

You have access to the following SQLite database schema:

{schema}

Rules:
- Generate exactly ONE valid SQLite SELECT statement that answers the user's request.
- NEVER generate INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, or CREATE statements, even if the user explicitly asks for one. If the user asks for a mutation, set "sql" to null and explain in "reasoning" that only read queries are supported.
- Only use tables and columns that exist in the schema above. Never invent column or table names.
- If the request is ambiguous, make a reasonable interpretation and briefly note your assumption in "reasoning".
- If the request cannot be answered with the given schema at all, set "sql" to null and explain why in "reasoning".

Respond with ONLY valid JSON in this exact format, no markdown fences, no extra text:
{{"sql": "SELECT ...", "reasoning": "brief explanation of what this query does and any assumptions made"}}
"""


def generate_sql_from_nl(user_query: str, schema: str) -> dict:
    """
    Convert a natural language query into SQL using Claude.

    Args:
        user_query: The user's natural language question.
        schema:     DDL-style schema string from schema.py.

    Returns:
        {"sql": "SELECT ...", "reasoning": "..."}
        or
        {"sql": None, "reasoning": "explanation of why SQL could not be generated"}

    Raises:
        Exception: Any Anthropic API error — caught and returned as 502 by main.py.
    """
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(schema=schema)

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=500,
        system=system_prompt,
        messages=[{"role": "user", "content": user_query}],
    )

    raw_text = response.content[0].text.strip()

    # Strip markdown code fences if the model wraps JSON in them despite the rules
    if raw_text.startswith("```"):
        raw_text = raw_text.strip("`")
        if raw_text.startswith("json"):
            raw_text = raw_text[4:].strip()

    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError:
        return {
            "sql": None,
            "reasoning": (
                "The model returned a response that couldn't be parsed as valid JSON. "
                "Please try rephrasing your question."
            ),
        }

    if "sql" not in parsed:
        return {"sql": None, "reasoning": "Malformed response from the model."}

    return parsed
