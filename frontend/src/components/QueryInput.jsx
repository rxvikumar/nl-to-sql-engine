import React from 'react'

/**
 * QueryInput — text area + submit button with loading state.
 *
 * Props:
 *   value      (string)   — controlled input value
 *   onChange   (fn)       — called with new string value
 *   onSubmit   (fn)       — called when "Run Query" is clicked
 *   isLoading  (bool)     — disables button and shows spinner when true
 */
export default function QueryInput({ value, onChange, onSubmit, isLoading }) {
  const handleKeyDown = (e) => {
    // Ctrl+Enter or Cmd+Enter submits the query
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      if (!isLoading && value.trim().length >= 5) onSubmit()
    }
  }

  return (
    <div
      className="rounded-xl border border-[#30363d] bg-[#161b22] p-5 shadow-lg"
      style={{ animation: 'fadeIn 0.3s ease-out forwards' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2.5 h-2.5 rounded-full bg-[#58a6ff] shadow-[0_0_6px_2px_rgba(88,166,255,0.4)]" />
        <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-widest">
          Natural Language Query
        </span>
      </div>

      {/* Input area */}
      <div className="relative">
        <textarea
          id="nl-query-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={3}
          placeholder="Show me the top 5 customers by total spend..."
          className="
            w-full resize-none rounded-lg border border-[#30363d] bg-[#0d1117]
            px-4 py-3 text-[#e6edf3] placeholder-[#6e7681]
            text-sm leading-relaxed
            focus:outline-none focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff]/30
            transition-all duration-200
          "
          disabled={isLoading}
        />

        {/* Character count hint */}
        <div className="absolute bottom-2 right-3 text-[10px] text-[#6e7681]">
          {value.length > 0 && `${value.length} chars — Ctrl+Enter to run`}
        </div>
      </div>

      {/* Suggested prompts */}
      <div className="flex flex-wrap gap-2 mt-3 mb-4">
        {[
          'List all products in the Electronics category',
          'Which orders were placed in the last 30 days?',
          'Show total revenue by product category',
          'Find customers who never placed an order',
        ].map((suggestion) => (
          <button
            key={suggestion}
            onClick={() => onChange(suggestion)}
            disabled={isLoading}
            className="
              px-3 py-1 rounded-full text-[11px] font-medium
              border border-[#30363d] bg-[#21262d] text-[#8b949e]
              hover:border-[#58a6ff] hover:text-[#58a6ff]
              transition-all duration-150 cursor-pointer
              disabled:opacity-40 disabled:cursor-not-allowed
            "
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Submit button */}
      <button
        id="run-query-btn"
        onClick={onSubmit}
        disabled={isLoading || value.trim().length < 5}
        className="
          flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold text-sm
          bg-[#58a6ff] text-[#0d1117]
          hover:bg-[#79b8ff] active:bg-[#4d9de0]
          disabled:opacity-40 disabled:cursor-not-allowed
          transition-all duration-200 shadow-[0_0_12px_rgba(88,166,255,0.2)]
          hover:shadow-[0_0_16px_rgba(88,166,255,0.35)]
        "
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Generating SQL…
          </>
        ) : (
          <>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Run Query
          </>
        )}
      </button>
    </div>
  )
}
