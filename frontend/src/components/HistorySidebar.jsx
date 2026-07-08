import React from 'react'

export default function HistorySidebar({ history, activeId, onSelect, onClear }) {
  const formatTime = (iso) => {
    const d = new Date(iso)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  const truncate = (str, maxLen = 52) =>
    str.length > maxLen ? str.slice(0, maxLen) + '…' : str

  return (
    <aside className="flex flex-col h-full bg-black/40">
      {/* Sidebar header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.05] bg-black/20 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <svg className="h-4 w-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">
            Query History
          </span>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClear}
            className="text-[11px] font-medium text-slate-500 hover:text-red-400 transition-colors duration-200"
            title="Clear history"
          >
            Clear
          </button>
        )}
      </div>

      {/* History list */}
      <div className="flex-1 overflow-y-auto">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center opacity-60">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-center mb-4">
              <svg className="h-6 w-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-medium">
              Queries will appear here
            </p>
          </div>
        ) : (
          <ul id="history-list" className="p-3 space-y-1.5">
            {[...history].reverse().map((entry) => {
              const isActive = entry.id === activeId
              const hasError = Boolean(entry.error)
              return (
                <li key={entry.id}>
                  <button
                    onClick={() => onSelect(entry)}
                    className={`
                      relative w-full text-left p-3.5 rounded-xl transition-all duration-300 group overflow-hidden
                      ${isActive
                        ? 'bg-indigo-500/10 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.1)]'
                        : 'bg-transparent border border-transparent hover:bg-white/[0.03] hover:border-white/[0.05]'
                      }
                    `}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 rounded-l-xl shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                    )}
                    
                    {/* Status indicator + time */}
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        {hasError ? (
                          <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                        ) : entry.rowCount === 0 ? (
                          <span className="w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                        )}
                        <span className={`text-[10px] font-semibold uppercase tracking-widest ${isActive ? 'text-indigo-400' : 'text-slate-500'}`}>
                          {hasError ? 'Failed' : entry.rowCount === 0 ? 'Empty' : 'Success'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-600 font-medium font-mono">
                        {formatTime(entry.timestamp)}
                      </span>
                    </div>

                    {/* Query text */}
                    <p className={`text-[13px] leading-snug line-clamp-2 ${isActive ? 'text-white' : 'text-slate-300 group-hover:text-slate-200'}`}>
                      {entry.nl}
                    </p>

                    {/* Result count / error message */}
                    {!hasError ? (
                      <p className="text-[11px] text-slate-500 mt-2 font-mono">
                        {entry.rowCount} {entry.rowCount === 1 ? 'row' : 'rows'}
                      </p>
                    ) : (
                      <p className="text-[11px] text-red-400/80 mt-2 truncate font-mono">
                        {entry.error}
                      </p>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </aside>
  )
}
