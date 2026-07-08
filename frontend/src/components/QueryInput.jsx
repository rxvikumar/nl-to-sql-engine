import React from 'react'

export default function QueryInput({ value, onChange, onSubmit, isLoading }) {
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      if (!isLoading && value.trim().length >= 5) onSubmit()
    }
  }

  const canSubmit = !isLoading && value.trim().length >= 5

  return (
    <div className="relative group animate-fade-in z-20">
      
      {/* Outer glow effect that appears on focus (simulated via group-focus-within) */}
      <div className="absolute -inset-[1px] bg-gradient-to-r from-indigo-500/0 via-indigo-500/40 to-purple-500/0 rounded-[17px] blur opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
      
      <div className="relative rounded-2xl border border-white/[0.08] bg-[#0c0c0e]/80 backdrop-blur-xl overflow-hidden shadow-2xl">
        
        {/* Card header label */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-white/[0.04] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              Query Interface
            </span>
          </div>
          <div className="flex items-center gap-1.5 opacity-60">
            <kbd className="px-1.5 py-0.5 text-[10px] font-medium text-slate-300 bg-white/10 rounded border border-white/5">Ctrl</kbd>
            <span className="text-[10px] text-slate-400">+</span>
            <kbd className="px-1.5 py-0.5 text-[10px] font-medium text-slate-300 bg-white/10 rounded border border-white/5">Enter</kbd>
          </div>
        </div>

        {/* Textarea */}
        <div className="px-6 pt-5 pb-3">
          <textarea
            id="nl-query-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={3}
            placeholder="e.g. Show me the top 5 customers by total spend..."
            className="
              w-full resize-none bg-transparent
              text-[17px] text-white placeholder-slate-600
              min-h-[90px] leading-relaxed tracking-wide
              focus:outline-none selection:bg-indigo-500/30
              transition-colors duration-150
            "
            disabled={isLoading}
          />
          {/* Char count */}
          <div className="flex justify-end h-4">
            {value.length > 0 && (
              <span className="text-[11px] text-slate-500 font-medium">
                {value.length} chars
              </span>
            )}
          </div>
        </div>

        {/* Suggested prompt chips */}
        <div className="px-6 pb-5 pt-1">
          <div className="flex flex-wrap gap-2">
            {[
              'List all products in Electronics',
              'Orders placed in the last 30 days',
              'Total revenue by product category',
              'Customers who never placed an order',
            ].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => onChange(suggestion)}
                disabled={isLoading}
                className="
                  px-3.5 py-1.5 rounded-lg text-[12px] font-medium
                  border border-white/[0.05] bg-white/[0.03] text-slate-400
                  hover:bg-indigo-500/10 hover:border-indigo-500/30 hover:text-indigo-300
                  transition-all duration-300 cursor-pointer
                  disabled:opacity-40 disabled:cursor-not-allowed
                  whitespace-nowrap shadow-sm
                "
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Submit button — Premium gradient bar */}
        <div className="px-6 pb-6 mt-1">
          <button
            id="run-query-btn"
            onClick={onSubmit}
            disabled={!canSubmit}
            className="
              relative w-full overflow-hidden
              flex items-center justify-center gap-2
              py-3.5 rounded-xl font-bold text-[14px] text-white
              bg-white/[0.03] border border-white/[0.08]
              hover:border-indigo-500/50 hover:shadow-[0_0_20px_rgba(99,102,241,0.2)]
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-white/[0.08] disabled:hover:shadow-none
              transition-all duration-300 group
            "
          >
            {/* Button inner gradient hover effect */}
            {!isLoading && canSubmit && (
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-0" />
            )}
            
            <div className="relative z-10 flex items-center gap-2">
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-indigo-400" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  <span className="text-indigo-100">Generating SQL…</span>
                </>
              ) : (
                <>
                  <svg className="h-4 w-4 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Run Query</span>
                </>
              )}
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
