import React from 'react'

/**
 * HistorySidebar — list of all queries run in this session.
 * Clicking a past entry restores its nl input, SQL, and results.
 * State is kept in App.jsx — no persistence across page reloads.
 *
 * Props:
 *   history       ([{id, nl, sql, columns, rows, rowCount, error, timestamp}])
 *   activeId      (string|null) — currently displayed entry id
 *   onSelect      (fn)          — called with history entry object on click
 *   onClear       (fn)          — clears all history
 */
export default function HistorySidebar({ history, activeId, onSelect, onClear }) {
  const formatTime = (iso) => {
    const d = new Date(iso)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  const truncate = (str, maxLen = 52) =>
    str.length > maxLen ? str.slice(0, maxLen) + '…' : str

  return (
    <aside className="flex flex-col h-full bg-[#161b22] border-r border-[#30363d]">
      {/* Sidebar header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#30363d] flex-shrink-0">
        <div className="flex items-center gap-2">
          <svg className="h-3.5 w-3.5 text-[#8b949e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-widest">
            History
          </span>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClear}
            className="text-[10px] text-[#6e7681] hover:text-[#f85149] transition-colors duration-150"
            title="Clear history"
          >
            Clear
          </button>
        )}
      </div>

      {/* History list */}
      <div className="flex-1 overflow-y-auto">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 text-center">
            <div className="w-10 h-10 rounded-full bg-[#21262d] flex items-center justify-center mb-3">
              <svg className="h-5 w-5 text-[#6e7681]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-xs text-[#6e7681] leading-relaxed">
              Your queries will appear here
            </p>
          </div>
        ) : (
          <ul id="history-list" className="py-2">
            {[...history].reverse().map((entry, displayIdx) => {
              const isActive = entry.id === activeId
              const hasError = Boolean(entry.error)
              return (
                <li key={entry.id}>
                  <button
                    onClick={() => onSelect(entry)}
                    className={`
                      w-full text-left px-4 py-3 transition-all duration-150
                      border-l-2 group
                      ${isActive
                        ? 'border-[#58a6ff] bg-[#58a6ff]/8'
                        : 'border-transparent hover:border-[#30363d] hover:bg-[#1c2128]'
                      }
                    `}
                  >
                    {/* Status indicator + time */}
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        hasError ? 'bg-[#f85149]' : 'bg-[#3fb950]'
                      }`} />
                      <span className="text-[10px] text-[#6e7681] font-mono">
                        {formatTime(entry.timestamp)}
                      </span>
                      {!hasError && (
                        <span className="ml-auto text-[10px] text-[#6e7681] font-mono">
                          {entry.rowCount} row{entry.rowCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    {/* Natural language query */}
                    <p className={`text-xs leading-snug ${
                      isActive ? 'text-[#e6edf3]' : 'text-[#8b949e] group-hover:text-[#c9d1d9]'
                    }`}>
                      {truncate(entry.nl)}
                    </p>

                    {/* Error badge */}
                    {hasError && (
                      <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded bg-[#f85149]/15 text-[#f85149] font-semibold uppercase tracking-wide">
                        Error
                      </span>
                    )}
                  </button>
                  {/* Divider between items */}
                  {displayIdx < history.length - 1 && (
                    <div className="mx-4 border-b border-[#21262d]" />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Footer count */}
      {history.length > 0 && (
        <div className="px-4 py-2 border-t border-[#30363d] flex-shrink-0">
          <p className="text-[10px] text-[#6e7681] text-center">
            {history.length} {history.length === 1 ? 'query' : 'queries'} this session
          </p>
        </div>
      )}
    </aside>
  )
}
