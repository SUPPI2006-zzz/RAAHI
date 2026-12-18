import {
  Accessibility,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Route,
  Scan,
  Tag,
  Waypoints,
} from 'lucide-react'

export default function MapControls({
  mode,
  isFullscreen,
  showLabels,
  showPathways,
  showAccessibility,
  showEdgeWeights,
  showIntersections,
  hasRoute,
  onZoomIn,
  onZoomOut,
  onReset,
  onFitCampus,
  onFitRoute,
  onToggleFullscreen,
  onToggleLabels,
  onTogglePathways,
  onToggleAccessibility,
  onToggleEdgeWeights,
  onToggleIntersections,
}) {
  const btnCls =
    'p-2.5 bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent-active)] transition-colors cursor-pointer disabled:opacity-40'
  const activeBtnCls =
    'p-2.5 bg-[var(--accent-active)] text-[#04101d] transition-colors cursor-pointer'

  return (
    <div
      className="flex flex-col gap-2"
      role="toolbar"
      aria-label="Map Controls"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-col rounded-xl overflow-hidden border border-[var(--border-subtle)] shadow-[var(--shadow-md)] divide-y divide-[var(--border-subtle)]">
        <button type="button" onClick={onZoomIn} title="Zoom in" aria-label="Zoom in" className={btnCls}>
          <Plus className="w-4 h-4" />
        </button>
        <button type="button" onClick={onZoomOut} title="Zoom out" aria-label="Zoom out" className={btnCls}>
          <Minus className="w-4 h-4" />
        </button>
        <button type="button" onClick={onReset} title="Reset map" aria-label="Reset map" className={btnCls}>
          <RotateCcw className="w-4 h-4" />
        </button>
        <button type="button" onClick={onFitCampus} title="Fit entire campus" aria-label="Fit entire campus" className={btnCls}>
          <Scan className="w-4 h-4" />
        </button>
        {hasRoute && (
          <button type="button" onClick={onFitRoute} title="Fit selected route" aria-label="Fit selected route" className={btnCls}>
            <Route className="w-4 h-4 text-[var(--accent-active)]" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          className={isFullscreen ? activeBtnCls : btnCls}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex flex-col rounded-xl overflow-hidden border border-[var(--border-subtle)] shadow-[var(--shadow-md)] divide-y divide-[var(--border-subtle)]">
        <button
          type="button"
          onClick={onToggleLabels}
          title="Toggle building labels"
          aria-label="Toggle building labels"
          className={showLabels ? activeBtnCls : btnCls}
        >
          <Tag className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onTogglePathways}
          title="Toggle pathways"
          aria-label="Toggle pathways"
          className={showPathways ? activeBtnCls : btnCls}
        >
          <Waypoints className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleAccessibility}
          title="Toggle accessibility layer"
          aria-label="Toggle accessibility layer"
          className={showAccessibility ? activeBtnCls : btnCls}
        >
          <Accessibility className="w-4 h-4" />
        </button>
      </div>

      {mode === 'graph' && (
        <div className="flex flex-col rounded-xl overflow-hidden border border-[var(--border-subtle)] shadow-[var(--shadow-md)] divide-y divide-[var(--border-subtle)] font-mono-tech text-[11px] font-semibold">
          <button
            type="button"
            onClick={onToggleEdgeWeights}
            title="Toggle edge weights"
            className={showEdgeWeights ? activeBtnCls : btnCls}
          >
            W
          </button>
          <button
            type="button"
            onClick={onToggleIntersections}
            title="Toggle intersection labels"
            className={showIntersections ? activeBtnCls : btnCls}
          >
            J
          </button>
        </div>
      )}
    </div>
  )
}
