import { Accessibility, Building2, Navigation, Star, X } from 'lucide-react'
import TextDecode from '../animations/TextDecode'

export default function LocationDetails({
  location,
  connectedEdges = [],
  onSetStart,
  onSetDestination,
  onNavigateHere,
  onSaveFavourite,
  onClose,
}) {
  if (!location) return null

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[var(--accent-active)] shrink-0" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              <TextDecode text={location.name} />
            </h2>
          </div>
          <div className="font-mono-tech text-[11px] uppercase text-[var(--text-secondary)]">
            {location.category} · ID: {location.building_id || location.id} · ({location.coordinates[0]}, {location.coordinates[1]})
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close location details"
          className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
        {location.description || 'Demonstration campus location.'}
      </p>

      <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tech">
        <span className="inline-flex items-center gap-1 text-[var(--accent-success)]">
          <Accessibility className="w-3.5 h-3.5" />
          {location.accessible ? 'Step-free access' : 'Limited accessibility'}
        </span>
        <span className="text-[var(--text-muted)]">
          Connected pathways: {connectedEdges.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSetStart(location.id)}
          className="px-3 py-1.5 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--accent-success)] text-[var(--accent-success)] cursor-pointer"
        >
          Set as Start
        </button>
        <button
          type="button"
          onClick={() => onSetDestination(location.id)}
          className="px-3 py-1.5 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-[var(--accent-warning)] cursor-pointer"
        >
          Set as Destination
        </button>
        {onNavigateHere && (
          <button
            type="button"
            onClick={() => onNavigateHere(location.id)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono-tech uppercase bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-semibold cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Navigate Here</span>
          </button>
        )}
        {onSaveFavourite && (
          <button
            type="button"
            onClick={() => onSaveFavourite(location)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-strong)] text-[var(--text-primary)] cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" />
            <span>Save Favourite</span>
          </button>
        )}
      </div>
    </div>
  )
}
