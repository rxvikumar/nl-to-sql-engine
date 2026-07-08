import React, { useState, useCallback } from 'react'
import QueryInput from './components/QueryInput'
import SqlDisplay from './components/SqlDisplay'
import ResultsTable from './components/ResultsTable'
import HistorySidebar from './components/HistorySidebar'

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
        const errMsg =
          data?.detail?.error ||
          data?.detail ||
          data?.error ||
          `Request failed with status ${res.status}`

        setError(errMsg)
        setHasResult(false)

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
    <div className="flex h-screen overflow-hidden text-slate-200 selection:bg-indigo-500/30">

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <div className="w-80 flex-shrink-0 overflow-hidden bg-black/40 backdrop-blur-xl border-r border-white/[0.05]">
        <HistorySidebar
          history={history}
          activeId={activeId}
          onSelect={handleHistorySelect}
          onClear={handleClearHistory}
        />
      </div>

      {/* ── Main panel ──────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Subtle top gradient glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-indigo-500/10 blur-[100px] pointer-events-none" />

        {/* ── Top bar ─────────────────────────────────────────────────── */}
        <header className="flex-shrink-0 z-10 border-b border-white/[0.05] bg-black/20 backdrop-blur-md">
          <div className="max-w-5xl mx-auto w-full px-8">
            {/* Title row */}
            <div className="flex items-center gap-4 py-4">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 p-[1px] shadow-lg shadow-indigo-500/20">
                <div className="w-full h-full bg-black/50 rounded-[11px] flex items-center justify-center backdrop-blur-sm">
                  <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                      d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7C5 4 4 5 4 7z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 9h6M9 13h4" />
                  </svg>
                </div>
              </div>

              <div>
                <h1 className="text-[17px] font-semibold text-white tracking-tight">
                  NL → SQL Engine
                </h1>
                <p className="text-[13px] text-slate-400 font-medium">
                  Ask questions in plain English
                </p>
              </div>

              {/* Right side: live status + API docs */}
              <div className="ml-auto flex items-center gap-3">
                <div className="flex items-center gap-2 text-[12px] text-slate-400 font-medium px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.05]">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  ecommerce.db
                </div>
                <a
                  href="http://localhost:8000/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] text-slate-400 hover:text-white font-medium px-3 py-1.5 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.05] transition-all duration-200"
                >
                  API Docs ↗
                </a>
              </div>
            </div>
          </div>
        </header>

        {/* ── Scrollable content ───────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto min-h-0 relative z-0 scroll-smooth">
          <div className="max-w-5xl mx-auto w-full px-8 py-10 space-y-8">

            {/* Input card */}
            <QueryInput
              value={nlInput}
              onChange={setNlInput}
              onSubmit={runQuery}
              isLoading={isLoading}
            />

            {/* Loading skeleton */}
            {isLoading && (
              <div className="space-y-4 animate-fade-in">
                <div className="skeleton h-32 rounded-2xl border border-white/[0.05]" />
                <div className="skeleton h-64 rounded-2xl border border-white/[0.05]" />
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

          </div>

          {/* Welcome state */}
          {!hasResult && !error && !isLoading && (
            <div className="flex items-center justify-center animate-fade-in" style={{ minHeight: 'calc(100vh - 350px)' }}>
              <div className="flex flex-col items-center text-center px-8 max-w-2xl w-full">

                {/* Hero Icon */}
                <div className="relative mb-8 group">
                  <div className="absolute inset-0 bg-indigo-500/20 rounded-3xl blur-xl group-hover:bg-indigo-500/30 transition-all duration-500" />
                  <div className="relative w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-center backdrop-blur-md">
                    <svg className="h-8 w-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M4 7c0-1.657 3.582-3 8-3s8 1.343 8 3M4 7v5c0 1.657 3.582 3 8 3s8-1.343 8-3V7M4 12v5c0 1.657 3.582 3 8 3s8-1.343 8-3v-5" />
                    </svg>
                  </div>
                </div>

                <h2 className="text-3xl font-bold text-white tracking-tight mb-4">
                  Data, simplified.
                </h2>
                <p className="text-base text-slate-400 leading-relaxed max-w-lg mb-12">
                  Query your database in natural language. We'll write the SQL, show our work, and fetch the results instantly.
                </p>

                {/* Database Schema Overview */}
                <div className="w-full">
                  <div className="flex items-center justify-between mb-4 px-1">
                    <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Connected Schema</h3>
                    <span className="text-xs text-slate-500 font-medium">4 Tables • 438 Rows Total</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-left">
                    {[
                      { table: 'customers', cols: 'id, name, email, city, signup_date', rows: '50 rows' },
                      { table: 'products', cols: 'id, name, category, price, stock_quantity', rows: '60 rows' },
                      { table: 'orders', cols: 'id, customer_id, order_date, status', rows: '80 rows' },
                      { table: 'order_items', cols: 'id, order_id, product_id, quantity, unit_price', rows: '248 rows' },
                    ].map(({ table, cols, rows }) => (
                      <div key={table} className="group rounded-xl border border-white/[0.05] bg-white/[0.02] p-4 hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-indigo-300 font-mono tracking-tight">{table}</span>
                          <span className="text-xs text-slate-500 font-medium bg-black/30 px-2 py-0.5 rounded-full">{rows}</span>
                        </div>
                        <p className="text-xs text-slate-400 font-mono leading-relaxed truncate opacity-80 group-hover:opacity-100 transition-opacity">{cols}</p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
