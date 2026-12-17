import { Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react'
import { computeRemainingMetrics } from './routeReplayUtils'

const REPLAY_SPEEDS = [0.5, 1, 2, 4]

export default function RouteReplay({
  routeResult,
  progress,
  playing,
  speed,
  followCamera,
  onPlayPause,
  onRestart,
  onPrevStep,
  onNextStep,
  onChangeSpeed,
  onToggleFollow,
  onExit,
}) {
  if (!routeResult) return null

  const { remainingMeters, remainingSeconds, activeInstructionIndex } =
    computeRemainingMetrics(routeResult, progress)
  const currentInstruction =
    routeResult.instructions?.[activeInstructionIndex] || null

  return (
    <div className="bg-[var(--bg-surface)] border-2 border-[var(--accent-active)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--accent-active)] font-semibold">
            SIMULATED ROUTE PREVIEW — NO LIVE GPS
          </div>
          <div className="text-xs text-[var(--text-primary)] mt-0.5">
            {currentInstruction?.text || 'Ready to preview journey.'}
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit route preview"
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-strong)] text-[var(--text-secondary)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono-tech text-xs">
        <div>
          <span className="text-[10px] text-[var(--text-muted)] block">REMAINING DIST</span>
          <span className="text-[var(--accent-active)] font-bold">{remainingMeters} m</span>
        </div>
        <div>
          <span className="text-[10px] text-[var(--text-muted)] block">EST. REMAINING</span>
          <span className="font-bold">~{remainingSeconds} s</span>
        </div>
        <div>
          <span className="text-[10px] text-[var(--text-muted)] block">PROGRESS</span>
          <span className="text-[var(--accent-success)] font-bold">{Math.round(progress * 100)}%</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Restart replay"
            onClick={onRestart}
            className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Previous replay step"
            onClick={onPrevStep}
            className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label={playing ? 'Pause replay' : 'Play replay'}
            onClick={onPlayPause}
            className="px-3 py-2 bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-mono-tech text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pause' : progress > 0 && progress < 1 ? 'Resume' : 'Play'}</span>
          </button>
          <button
            type="button"
            aria-label="Next replay step"
            onClick={onNextStep}
            className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex border border-[var(--border-subtle)]">
            {REPLAY_SPEEDS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onChangeSpeed(spd)}
                className={`px-2 py-1 text-[11px] font-mono-tech cursor-pointer ${
                  speed === spd
                    ? 'bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-semibold'
                    : 'bg-[var(--bg-muted)] text-[var(--text-secondary)]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={followCamera}
              onChange={(e) => onToggleFollow(e.target.checked)}
            />
            <span>Follow</span>
          </label>
        </div>
      </div>
    </div>
  )
}
