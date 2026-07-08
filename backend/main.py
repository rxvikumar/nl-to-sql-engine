"""
main.py — FastAPI application entry point.

Orchestrates the NL → SQL pipeline:
  1. Validate input length
  2. Build schema string from the live database
  3. Call generate_sql_from_nl() (LLM stub or real implementation)
  4. Run safety check on the generated SQL
  5. Execute the validated SQL
  6. Return structured results

All errors are returned as clean JSON — no raw stack traces ever reach the client.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from schema import build_schema_string
from llm import generate_sql_from_nl
from safety import is_safe_sql
from query_runner import execute_query, QueryExecutionError

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="NL-to-SQL Engine",
    description="Natural language to SQL query engine backed by SQLite.",
    version="1.0.0",
)

# CORS — allow the Vite dev server to call the API.
# In production, replace the wildcard origin with your actual frontend domain.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite default
        "http://localhost:3000",  # fallback
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------

class QueryRequest(BaseModel):
    natural_language: str


class QueryResponse(BaseModel):
    sql: str
    reasoning: str
    columns: list[str]
    rows: list[list]
    row_count: int


class ErrorResponse(BaseModel):
    error: str

# ---------------------------------------------------------------------------
# Input validation
# ---------------------------------------------------------------------------

MIN_QUERY_LENGTH = 5  # characters


def validate_input(text: str) -> None:
    """
    Raise HTTPException(400) if the natural language input is too short.
    A very short input can't meaningfully describe a query and would waste
    an LLM API call (or return garbage SQL from the stub).
    """
    stripped = text.strip() if text else ""
    if len(stripped) < MIN_QUERY_LENGTH:
        raise HTTPException(
            status_code=400,
            detail={
                "error": (
                    f"Please enter a more descriptive question "
                    f"(minimum {MIN_QUERY_LENGTH} characters). "
                    f"Example: 'Show me the top 5 customers by total spend'"
                )
            },
        )

# ---------------------------------------------------------------------------
# Main endpoint
# ---------------------------------------------------------------------------

@app.post("/api/query", response_model=QueryResponse)
async def query_endpoint(request: QueryRequest):
    """
    POST /api/query

    Accepts a natural language question and returns the generated SQL,
    column metadata, and query results.

    Pipeline:
        validate input → build schema → call LLM → safety check → execute → respond
    """
    # Step 1 — Validate input
    validate_input(request.natural_language)

    # Step 2 — Build schema string for the LLM prompt
    try:
        schema = build_schema_string()
    except Exception:
        raise HTTPException(
            status_code=500,
            detail={"error": "Failed to read the database schema. Please try again."},
        )

    # Step 3 — Call the LLM (stubbed or real)
    try:
        llm_result = generate_sql_from_nl(
            user_query=request.natural_language.strip(),
            schema=schema,
        )
        generated_sql = llm_result.get("sql")  # may be None if model declined
        reasoning: str = llm_result.get("reasoning", "")
    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail={"error": f"The SQL generation step failed: {str(e)}"},
        )

    # Model self-declined (e.g. mutation request) — return clean 400 with explanation
    if generated_sql is None:
        raise HTTPException(
            status_code=400,
            detail={"error": reasoning or "The model declined to generate SQL for this request."},
        )

    generated_sql = generated_sql.strip()
    if not generated_sql:
        raise HTTPException(
            status_code=400,
            detail={"error": "The model returned an empty SQL query. Please rephrase your question."},
        )

    # Step 4 — Safety check
    safe, reason = is_safe_sql(generated_sql)
    if not safe:
        raise HTTPException(
            status_code=403,
            detail={"error": reason},
        )

    # Step 5 — Execute the validated SQL
    try:
        result = execute_query(generated_sql)
    except QueryExecutionError as e:
        raise HTTPException(
            status_code=422,
            detail={
                "error": (
                    "The query referenced something that doesn't exist in the database. "
                    f"Details: {str(e)}"
                )
            },
        )
    except Exception:
        raise HTTPException(
            status_code=500,
            detail={"error": "An unexpected error occurred while executing the query."},
        )

    # Step 6 — Return results (0 rows is a normal, non-error response)
    return QueryResponse(
        sql=generated_sql,
        reasoning=reasoning,
        columns=result["columns"],
        rows=result["rows"],
        row_count=result["row_count"],
    )


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/api/health")
async def health():
    return {"status": "ok", "message": "NL-to-SQL Engine is running."}
