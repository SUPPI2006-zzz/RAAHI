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
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3 shadow-[var(--shadow-lg)]">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[var(--accent-active)] shrink-0" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              <TextDecode text={location.name} />
            </h2>
          </div>
          <div className="text-xs text-[var(--text-secondary)] capitalize">
            {location.category}
            {location.building_id ? ` · ${location.building_id}` : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close location details"
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
        {location.description || 'Demonstration campus location.'}
      </p>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-success)] font-medium">
          <Accessibility className="w-3.5 h-3.5" />
          {location.accessible ? 'Step-free access' : 'Limited accessibility'}
        </span>
        <span className="text-[var(--text-muted)]">
          {connectedEdges.length} connected pathways
        </span>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSetStart(location.id)}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--accent-success)] hover:border-[var(--accent-success)] transition-colors cursor-pointer"
        >
          Set as Start
        </button>
        <button
          type="button"
          onClick={() => onSetDestination(location.id)}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--accent-warning)] hover:border-[var(--accent-warning)] transition-colors cursor-pointer"
        >
          Set as Destination
        </button>
        {onNavigateHere && (
          <button
            type="button"
            onClick={() => onNavigateHere(location.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent-active)] text-[#04101d] shadow-[var(--shadow-sm)] hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Navigate Here</span>
          </button>
        )}
        {onSaveFavourite && (
          <button
            type="button"
            onClick={() => onSaveFavourite(location)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-active)] transition-colors cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" />
            <span>Save Favourite</span>
          </button>
        )}
      </div>
    </div>
  )
}
