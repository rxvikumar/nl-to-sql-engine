import React, { useState, useCallback } from 'react'
import QueryInput from './components/QueryInput'
import SqlDisplay from './components/SqlDisplay'
import ResultsTable from './components/ResultsTable'
import HistorySidebar from './components/HistorySidebar'

/**
 * App — root component.
 *
 * State:
 *   nlInput   — current value of the natural language input box
 *   isLoading — true while the API request is in flight
 *   result    — last successful API response { sql, reasoning, columns, rows, rowCount }
 *   error     — last error string, or null
 *   hasResult — true once at least one query has completed (even with 0 rows)
 *   history   — array of all query entries run this session
 *   activeId  — id of the currently displayed history entry (for sidebar highlight)
 */
export default function App() {
  const [nlInput, setNlInput]     = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult]       = useState(null)
  const [error, setError]         = useState(null)
  const [hasResult, setHasResult] = useState(false)
  const [history, setHistory]     = useState([])
  const [activeId, setActiveId]   = useState(null)

  // ── API call ──────────────────────────────────────────────────────────────
  const runQuery = useCallback(async () => {
    if (isLoading || nlInput.trim().length < 5) return

    setIsLoading(true)
    setError(null)
    setResult(null)
    setHasResult(false)

    const entryId = crypto.randomUUID()

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ natural_language: nlInput.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        // Extract the error message from FastAPI's { "detail": { "error": "..." } } shape
        const errMsg =
          data?.detail?.error ||
          data?.detail ||
          data?.error ||
          `Request failed with status ${res.status}`

        setError(errMsg)
        setHasResult(false)

        // Still add to history so user can review failed queries
        const entry = {
          id: entryId,
          nl: nlInput.trim(),
          sql: null,
          reasoning: null,
          columns: [],
          rows: [],
          rowCount: 0,
          error: errMsg,
          timestamp: new Date().toISOString(),
        }
        setHistory((prev) => [...prev, entry])
        setActiveId(entryId)
      } else {
        setResult(data)
        setHasResult(true)

        const entry = {
          id: entryId,
          nl: nlInput.trim(),
          sql: data.sql,
          reasoning: data.reasoning,
          columns: data.columns,
          rows: data.rows,
          rowCount: data.row_count,
          error: null,
          timestamp: new Date().toISOString(),
        }
        setHistory((prev) => [...prev, entry])
        setActiveId(entryId)
      }
    } catch (networkErr) {
      const msg = 'Could not reach the backend. Is the FastAPI server running on port 8000?'
      setError(msg)
      setHasResult(false)
      const entry = {
        id: entryId,
        nl: nlInput.trim(),
        sql: null,
        reasoning: null,
        columns: [],
        rows: [],
        rowCount: 0,
        error: msg,
        timestamp: new Date().toISOString(),
      }
      setHistory((prev) => [...prev, entry])
      setActiveId(entryId)
    } finally {
      setIsLoading(false)
    }
  }, [nlInput, isLoading])

  // ── Restore a history entry into the main view ────────────────────────────
  const handleHistorySelect = (entry) => {
    setNlInput(entry.nl)
    setActiveId(entry.id)
    if (entry.error) {
      setError(entry.error)
      setResult(null)
      setHasResult(false)
    } else {
      setError(null)
      setResult({
        sql: entry.sql,
        reasoning: entry.reasoning,
        columns: entry.columns,
        rows: entry.rows,
        row_count: entry.rowCount,
      })
      setHasResult(true)
    }
  }

  const handleClearHistory = () => {
    setHistory([])
    setActiveId(null)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0d1117]">

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <div className="w-72 flex-shrink-0 overflow-hidden">
        <HistorySidebar
          history={history}
          activeId={activeId}
          onSelect={handleHistorySelect}
          onClear={handleClearHistory}
        />
      </div>

      {/* ── Main panel ──────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar */}
        <header className="flex-shrink-0 flex items-center gap-3 px-6 py-3.5 border-b border-[#30363d] bg-[#161b22]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1f6feb] to-[#58a6ff] flex items-center justify-center shadow-[0_0_12px_rgba(88,166,255,0.3)]">
              <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7C5 4 4 5 4 7z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9h6M9 13h4" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#e6edf3] leading-none">NL → SQL Engine</h1>
              <p className="text-[10px] text-[#6e7681] mt-0.5">Ask questions in plain English</p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-[10px] text-[#6e7681] px-2.5 py-1 rounded-full border border-[#30363d] bg-[#21262d]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3fb950] animate-pulse" />
              SQLite · ecommerce.db
            </span>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-[#8b949e] hover:text-[#58a6ff] px-2.5 py-1 rounded-full border border-[#30363d] hover:border-[#58a6ff] transition-all duration-150"
            >
              API Docs ↗
            </a>
          </div>
        </header>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Input */}
          <QueryInput
            value={nlInput}
            onChange={setNlInput}
            onSubmit={runQuery}
            isLoading={isLoading}
          />

          {/* Loading skeleton */}
          {isLoading && (
            <div className="space-y-3 animate-fade-in">
              <div className="skeleton h-32 rounded-xl" />
              <div className="skeleton h-48 rounded-xl" />
            </div>
          )}

          {/* SQL display (shown BEFORE results per spec) */}
          {!isLoading && result?.sql && (
            <SqlDisplay sql={result.sql} reasoning={result.reasoning} />
          )}

          {/* Results table / error / empty state */}
          {!isLoading && (
            <ResultsTable
              columns={result?.columns ?? []}
              rows={result?.rows ?? []}
              rowCount={result?.row_count ?? 0}
              error={error}
              hasResult={hasResult}
            />
          )}

          {/* Welcome card — shown only before first query */}
          {!hasResult && !error && !isLoading && (
            <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1f6feb]/20 to-[#58a6ff]/20 border border-[#58a6ff]/20 flex items-center justify-center mx-auto mb-4">
                <svg className="h-8 w-8 text-[#58a6ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-[#e6edf3] mb-2">
                Ask anything about your e-commerce data
              </h2>
              <p className="text-sm text-[#8b949e] max-w-md mx-auto leading-relaxed">
                Type a question in plain English above. The engine will generate SQL,
                show you exactly what it built, then run it against the live database.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  { label: '50 customers', color: 'blue' },
                  { label: '60 products', color: 'purple' },
                  { label: '80 orders', color: 'green' },
                  { label: '248 order_items', color: 'orange' },
                ].map(({ label, color }) => {
                  const colors = {
                    blue:   'bg-[#58a6ff]/10 text-[#58a6ff] border-[#58a6ff]/20',
                    purple: 'bg-[#bc8cff]/10 text-[#bc8cff] border-[#bc8cff]/20',
                    green:  'bg-[#3fb950]/10 text-[#3fb950] border-[#3fb950]/20',
                    orange: 'bg-[#d29922]/10 text-[#d29922] border-[#d29922]/20',
                  }
                  return (
                    <span key={label} className={`px-3 py-1 rounded-full text-xs font-medium border ${colors[color]}`}>
                      {label}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
