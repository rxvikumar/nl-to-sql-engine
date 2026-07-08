import React from 'react'

export default function SqlDisplay({ sql, reasoning }) {
  if (!sql) return null

  return (
    <div className="relative group animate-fade-in z-10">
      <div className="relative rounded-2xl border border-white/[0.08] bg-[#0c0c0e]/80 backdrop-blur-xl overflow-hidden shadow-xl">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-white/[0.04] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Generated SQL</span>
          </div>
        </div>

        {/* SQL Code Block */}
        <div className="p-6 bg-black/40">
          <pre className="text-[13px] font-mono text-blue-200 overflow-x-auto leading-relaxed whitespace-pre-wrap break-words">
            <code>{sql}</code>
          </pre>
        </div>

        {/* Reasoning Footer */}
        {reasoning && (
          <div className="px-6 py-4 bg-white/[0.02] border-t border-white/[0.04]">
            <div className="flex gap-3">
              <svg className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-[13px] text-slate-400 leading-relaxed italic">
                {reasoning}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
