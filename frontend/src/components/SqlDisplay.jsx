import React, { useState } from 'react'

/**
 * SqlDisplay — read-only code block showing the generated SQL.
 * Displayed BEFORE results, as required by the spec.
 *
 * Props:
 *   sql       (string) — the SQL to display
 *   reasoning (string) — LLM's explanation of the query
 */
export default function SqlDisplay({ sql, reasoning }) {
  const [copied, setCopied] = useState(false)

  if (!sql) return null

  const handleCopy = () => {
    navigator.clipboard.writeText(sql).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  // Minimal keyword-based syntax highlighting
  const highlightSQL = (rawSql) => {
    const keywords = [
      'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN',
      'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'AS',
      'AND', 'OR', 'NOT', 'IN', 'LIKE', 'BETWEEN', 'IS', 'NULL', 'DISTINCT',
      'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'COALESCE',
      'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
      'DESC', 'ASC',
    ]

    // Build regex that matches keywords as whole words (case-insensitive)
    const pattern = new RegExp(`\\b(${keywords.join('|')})\\b`, 'gi')

    // Split on keyword boundaries and map to spans
    const parts = rawSql.split(pattern)
    return parts.map((part, i) => {
      const upper = part.toUpperCase()
      if (keywords.includes(upper)) {
        return (
          <span key={i} className="text-[#79c0ff] font-semibold">
            {part}
          </span>
        )
      }
      // Strings (single-quoted)
      if (/^'.*'$/.test(part)) {
        return <span key={i} className="text-[#a5d6ff]">{part}</span>
      }
      // Numbers
      if (/^\d+(\.\d+)?$/.test(part)) {
        return <span key={i} className="text-[#f0a45d]">{part}</span>
      }
      return <span key={i} className="text-[#e6edf3]">{part}</span>
    })
  }

  return (
    <div
      className="rounded-xl border border-[#30363d] bg-[#161b22] overflow-hidden shadow-lg"
      style={{ animation: 'fadeIn 0.3s ease-out forwards' }}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#30363d] bg-[#1c2128]">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#3fb950] shadow-[0_0_6px_2px_rgba(63,185,80,0.4)]" />
          <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-widest">
            Generated SQL
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="
            flex items-center gap-1.5 px-3 py-1 rounded-md text-xs
            border border-[#30363d] text-[#8b949e]
            hover:border-[#58a6ff] hover:text-[#58a6ff]
            transition-all duration-150
          "
        >
          {copied ? (
            <>
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy
            </>
          )}
        </button>
      </div>

      {/* SQL code block */}
      <div className="overflow-x-auto">
        <pre
          id="sql-display-block"
          className="p-4 text-sm leading-relaxed font-mono whitespace-pre-wrap break-words"
        >
          {highlightSQL(sql)}
        </pre>
      </div>

      {/* Reasoning section */}
      {reasoning && (
        <div className="px-4 py-3 border-t border-[#30363d] bg-[#0d1117]/50">
          <p className="text-xs text-[#8b949e] leading-relaxed">
            <span className="font-semibold text-[#6e7681] uppercase tracking-wide text-[10px] mr-2">
              Reasoning:
            </span>
            {reasoning}
          </p>
        </div>
      )}
    </div>
  )
}
