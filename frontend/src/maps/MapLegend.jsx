import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

export default function MapLegend({ showAccessibility = false }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-xs shadow-[var(--shadow-md)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-[var(--text-primary)] font-medium cursor-pointer hover:bg-[var(--bg-muted)] transition-colors"
      >
        <span>Map Legend</span>
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="px-3 pb-3 pt-2 border-t border-[var(--border-subtle)] space-y-2 text-[11px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded-full bg-[var(--accent-active)] inline-block" />
            <span>Active Route</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded-full bg-[var(--accent-success)] inline-block" />
            <span>Start (S) / Accessible</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded-full bg-[var(--accent-warning)] inline-block" />
            <span>Destination (D) / Blocked</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[var(--text-secondary)] inline-block" />
            <span>Alternative / Stairs</span>
          </div>
          {showAccessibility && (
            <div className="pt-1.5 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
              Dotted gray: unverified accessibility
            </div>
          )}
        </div>
      )}
    </div>
  )
}
