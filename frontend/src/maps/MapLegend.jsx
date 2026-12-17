import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

export default function MapLegend({ showAccessibility = false }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-mono-tech">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-[var(--text-primary)] cursor-pointer"
      >
        <span className="uppercase tracking-wider">Legend</span>
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="px-2.5 pb-2.5 pt-1 border-t border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 bg-[var(--accent-active)] inline-block" />
            <span>Active Route</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 bg-[var(--accent-success)] inline-block" />
            <span>Start (S) / Accessible</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 bg-[var(--accent-warning)] inline-block" />
            <span>Dest (D) / Blocked (✕)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[var(--text-secondary)] inline-block" />
            <span>Alternative / Stairs</span>
          </div>
          {showAccessibility && (
            <div className="pt-1 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-secondary)]">
              Gray dotted: Unverified accessibility
            </div>
          )}
        </div>
      )}
    </div>
  )
}
