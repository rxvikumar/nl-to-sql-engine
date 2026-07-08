import React, { useState } from 'react'

export default function ResultsTable({ columns, rows, rowCount, error, hasResult }) {
  const [sortConfig, setSortConfig] = useState({ key: null, dir: 'asc' })

  if (!hasResult && !error) return null

  // ── Error state ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="relative group animate-fade-in z-10">
        <div className="absolute -inset-[1px] bg-red-500/20 rounded-[17px] blur-sm opacity-50" />
        <div className="relative rounded-2xl border border-red-500/20 bg-[#0c0c0e]/80 backdrop-blur-xl p-6 shadow-2xl">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-red-400 mb-1.5 text-sm">Query Error</h3>
              <p className="text-sm text-slate-300 leading-relaxed font-mono">{error}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Empty state ──────────────────────────────────────────────────────────
  if (hasResult && rowCount === 0) {
    return (
      <div className="relative animate-fade-in z-10">
        <div className="relative rounded-2xl border border-amber-500/20 bg-[#0c0c0e]/80 backdrop-blur-xl p-8 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
            <svg className="h-6 w-6 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="font-semibold text-amber-400 mb-2">No Results Found</p>
          <p className="text-sm text-slate-400">
            The query executed successfully but returned zero rows.
          </p>
        </div>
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
    <div className="relative animate-fade-in z-10">
      <div className="relative rounded-2xl border border-white/[0.08] bg-[#0c0c0e]/80 backdrop-blur-xl overflow-hidden shadow-2xl">
        
        {/* Header with row count */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-white/[0.04] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Query Results</span>
          </div>
          <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            {rowCount} {rowCount === 1 ? 'row' : 'rows'} returned
          </span>
        </div>

        {/* Scrollable table body */}
        <div className="overflow-auto" style={{ maxHeight: '500px' }}>
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 bg-[#0c0c0e]/95 backdrop-blur-xl z-10 shadow-sm border-b border-white/[0.05]">
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    onClick={() => handleSort(idx)}
                    className="
                      px-6 py-3.5 text-left text-xs font-semibold text-slate-400
                      uppercase tracking-wider
                      cursor-pointer hover:text-white hover:bg-white/[0.02]
                      transition-colors duration-200 select-none whitespace-nowrap
                    "
                  >
                    <span className="flex items-center gap-1.5">
                      {col}
                      {sortConfig.key === idx ? (
                        <span className="text-indigo-400 font-bold">
                          {sortConfig.dir === 'asc' ? '↑' : '↓'}
                        </span>
                      ) : (
                        <span className="text-slate-600 opacity-50">↕</span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {sortedRows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-white/[0.02] transition-colors duration-150"
                >
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className="px-6 py-3 text-slate-300 font-mono text-[13px] whitespace-nowrap max-w-xs truncate"
                      title={cell !== null ? String(cell) : 'NULL'}
                    >
                      {cell === null ? (
                        <span className="text-slate-500 italic">NULL</span>
                      ) : typeof cell === 'number' ? (
                        <span className="text-indigo-300 font-semibold">{cell}</span>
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
    </div>
  )
}
