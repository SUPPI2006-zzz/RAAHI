import { RotateCcw, SkipBack, SkipForward } from 'lucide-react'

export default function RouteInstructions({
  instructions = [],
  activeStepIndex = null,
  onSelectStep,
  onResetSteps,
}) {
  if (!instructions.length) return null

  const currentIdx = activeStepIndex ?? -1

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-wide">
            Turn-by-Turn Instructions
          </h3>
          <span className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
            SIMULATED ROUTE PREVIEW (NO LIVE GPS)
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous instruction"
            onClick={() => onSelectStep(Math.max(0, currentIdx - 1))}
            disabled={currentIdx <= 0}
            className="p-1.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] cursor-pointer disabled:opacity-40"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next instruction"
            onClick={() =>
              onSelectStep(Math.min(instructions.length - 1, currentIdx + 1))
            }
            disabled={currentIdx >= instructions.length - 1}
            className="p-1.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] cursor-pointer disabled:opacity-40"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="View complete route"
            onClick={onResetSteps}
            className="px-2 py-1 text-[10px] font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-subtle)] cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Full</span>
          </button>
        </div>
      </div>

      <ol className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)]">
        {instructions.map((inst, idx) => {
          const isActive = idx === activeStepIndex
          return (
            <li key={inst.step}>
              <button
                type="button"
                onClick={() => onSelectStep(isActive ? null : idx)}
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-l-2 border-[var(--accent-warning)]'
                    : 'hover:bg-[var(--bg-muted)]'
                }`}
              >
                <span className="text-[var(--text-primary)]">
                  <span className="font-mono-tech text-[var(--accent-active)] mr-2">
                    {String(inst.step).padStart(2, '0')}
                  </span>
                  {inst.text}
                </span>
                {inst.distance_meters > 0 && (
                  <span className="font-mono-tech text-[var(--text-muted)] shrink-0">
                    {inst.distance_meters} m
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
