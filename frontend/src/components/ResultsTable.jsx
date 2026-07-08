import React, { useState } from 'react'

/**
 * ResultsTable — dynamic column results table with:
 *   - Row count badge ("Showing N results")
 *   - Scrollable body when rows > 15
 *   - Empty state (0 rows, no error)
 *   - Error state (red border + message)
 *
 * Props:
 *   columns   ([string])   — column header names
 *   rows      ([[any]])    — array of row arrays
 *   rowCount  (number)     — total row count
 *   error     (string|null)— error message, or null
 *   hasResult (bool)       — true once a query has run (even if 0 rows)
 */
export default function ResultsTable({ columns, rows, rowCount, error, hasResult }) {
  const [sortConfig, setSortConfig] = useState({ key: null, dir: 'asc' })

  // Nothing to show until a query has run
  if (!hasResult && !error) return null

  // ── Error state ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <div
        id="error-display"
        className="
          rounded-xl border border-[#f85149]/40 bg-[#f85149]/5
          p-5 shadow-lg animate-fade-in
        "
        style={{ animation: 'fadeIn 0.3s ease-out forwards' }}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#f85149]/15 flex items-center justify-center mt-0.5">
            <svg className="h-4 w-4 text-[#f85149]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-[#f85149] mb-1 text-sm">Query Error</h3>
            <p className="text-sm text-[#e6edf3]/80 leading-relaxed">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  // ── Empty state ──────────────────────────────────────────────────────────
  if (hasResult && rowCount === 0) {
    return (
      <div
        id="empty-results"
        className="
          rounded-xl border border-[#d29922]/30 bg-[#d29922]/5
          p-8 text-center shadow-lg
        "
        style={{ animation: 'fadeIn 0.3s ease-out forwards' }}
      >
        <div className="w-12 h-12 rounded-full bg-[#d29922]/10 flex items-center justify-center mx-auto mb-3">
          <svg className="h-6 w-6 text-[#d29922]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="font-semibold text-[#d29922] mb-1">No Results</p>
        <p className="text-sm text-[#8b949e]">
          Query ran successfully but returned no results.
        </p>
      </div>
    )
  }

  if (!hasResult) return null

  // ── Sort logic ───────────────────────────────────────────────────────────
  const handleSort = (colIdx) => {
    setSortConfig((prev) => ({
      key: colIdx,
      dir: prev.key === colIdx && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const sortedRows = [...rows].sort((a, b) => {
    if (sortConfig.key === null) return 0
    const av = a[sortConfig.key]
    const bv = b[sortConfig.key]
    if (av === bv) return 0
    const cmp = av < bv ? -1 : 1
    return sortConfig.dir === 'asc' ? cmp : -cmp
  })

  // ── Results table ────────────────────────────────────────────────────────
  return (
    <div
      id="results-table"
      className="rounded-xl border border-[#30363d] bg-[#161b22] overflow-hidden shadow-lg"
      style={{ animation: 'fadeIn 0.3s ease-out forwards' }}
    >
      {/* Header with row count */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#30363d] bg-[#1c2128]">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#bc8cff] shadow-[0_0_6px_2px_rgba(188,140,255,0.4)]" />
          <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-widest">Results</span>
        </div>
        <span
          id="row-count-badge"
          className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#bc8cff]/15 text-[#bc8cff] border border-[#bc8cff]/30"
        >
          Showing {rowCount} {rowCount === 1 ? 'result' : 'results'}
        </span>
      </div>

      {/* Scrollable table body — limited to ~15 rows visible */}
      <div className="overflow-auto" style={{ maxHeight: '420px' }}>
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-[#1c2128] z-10">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  onClick={() => handleSort(idx)}
                  className="
                    px-4 py-2.5 text-left text-xs font-semibold text-[#8b949e]
                    uppercase tracking-wider border-b border-[#30363d]
                    cursor-pointer hover:text-[#e6edf3] hover:bg-[#21262d]
                    transition-colors duration-150 select-none whitespace-nowrap
                  "
                >
                  <span className="flex items-center gap-1">
                    {col}
                    {sortConfig.key === idx ? (
                      <span className="text-[#58a6ff]">
                        {sortConfig.dir === 'asc' ? ' ↑' : ' ↓'}
                      </span>
                    ) : (
                      <span className="text-[#30363d]"> ↕</span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                className={`
                  border-b border-[#21262d] last:border-0
                  hover:bg-[#1c2128] transition-colors duration-100
                  ${rowIdx % 2 === 0 ? 'bg-transparent' : 'bg-[#161b22]/50'}
                `}
              >
                {row.map((cell, cellIdx) => (
                  <td
                    key={cellIdx}
                    className="px-4 py-2.5 text-[#e6edf3] font-mono text-xs whitespace-nowrap max-w-xs truncate"
                    title={cell !== null ? String(cell) : 'NULL'}
                  >
                    {cell === null ? (
                      <span className="text-[#6e7681] italic">NULL</span>
                    ) : typeof cell === 'number' ? (
                      <span className="text-[#f0a45d]">{cell}</span>
                    ) : (
                      String(cell)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
