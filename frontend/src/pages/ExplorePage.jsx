import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Accessibility, ArrowRight, Search, X } from 'lucide-react'
import SplitFlap from '../animations/SplitFlap'
import MechanicalSelector from '../animations/MechanicalSelector'
import CampusMap from '../maps/CampusMap'
import LocationDetails from '../maps/LocationDetails'
import { apiClient } from '../services/apiClient'
import { useNavigation } from '../hooks/useNavigation'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../hooks/useAuth'

export default function ExplorePage() {
  const navigate = useNavigate()
  const { preferences, updatePreference } = useTheme()
  const { isAuthenticated, accessToken } = useAuth()
  const {
    locations,
    categories,
    graphData,
    loadingCampus,
    campusError,
    reloadCampus,
    sourceId,
    setSourceId,
    destinationId,
    setDestinationId,
    selectedLocation,
    setSelectedLocation,
    routeResult,
    alternatives,
    activeRouteIndex,
    setActiveRouteIndex,
    blockedEdges,
    setBlockedEdges,
    calculateRoute,
    routeLoading,
  } = useNavigation()

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [displayedLocations, setDisplayedLocations] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [favMsg, setFavMsg] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const trimmed = searchQuery.trim()

    if (!trimmed) {
      const filtered =
        activeCategory === 'all'
          ? locations
          : locations.filter((l) => l.category === activeCategory)
      setDisplayedLocations(filtered)
      return () => controller.abort()
    }

    setSearchLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiClient.searchLocations(trimmed, { limit: 24 }, controller.signal)
        const rows = res?.data?.results || []
        setDisplayedLocations(
          activeCategory === 'all'
            ? rows
            : rows.filter((l) => l.category === activeCategory),
        )
      } catch {
        // Ignore abort/transient errors
      } finally {
        setSearchLoading(false)
      }
    }, 150)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searchQuery, activeCategory, locations])

  const connectedEdges = useMemo(() => {
    if (!selectedLocation || !graphData?.edges) return []
    return graphData.edges.filter(
      (e) => e.source === selectedLocation.id || e.destination === selectedLocation.id,
    )
  }, [selectedLocation, graphData])

  const handleFindRoute = async () => {
    await calculateRoute({ source: sourceId, destination: destinationId })
    navigate('/navigate')
  }

  const handleSaveFavourite = async (loc) => {
    setFavMsg('')
    if (!isAuthenticated || !accessToken) {
      setFavMsg('Sign in to save favourite locations.')
      return
    }
    try {
      await apiClient.addFavourite(accessToken, { location_id: loc.id })
      setFavMsg(`Saved ${loc.name} to favourites.`)
    } catch (err) {
      setFavMsg(err.message || 'Unable to save favourite.')
    }
  }

  return (
    <div className="min-h-[calc(100vh-var(--mobile-nav-height))] lg:min-h-screen flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Directory & Route Controls */}
      <section className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col lg:h-screen">
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-lg font-bold">Explore Campus</h1>
            <SplitFlap value={`${locations.length} LOCS`} className="text-[11px]" />
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search campus buildings"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search CSE, Library, Canteen..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-2.5 py-1 text-[11px] font-mono-tech uppercase border shrink-0 cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[var(--accent-active)] text-[var(--accent-active-ink)] border-[var(--accent-active)] font-semibold'
                  : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.category}
                type="button"
                onClick={() => setActiveCategory(cat.category)}
                className={`px-2.5 py-1 text-[11px] font-mono-tech uppercase border shrink-0 cursor-pointer ${
                  activeCategory === cat.category
                    ? 'bg-[var(--accent-active)] text-[var(--accent-active-ink)] border-[var(--accent-active)] font-semibold'
                    : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {cat.category} ({cat.count})
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)] max-h-[240px] lg:max-h-none">
          {loadingCampus && (
            <div className="p-4 text-xs font-mono-tech text-[var(--text-secondary)]">
              Loading demonstration campus locations...
            </div>
          )}
          {campusError && (
            <div className="p-4 text-xs text-[var(--accent-warning)] space-y-2">
              <div>{campusError}</div>
              <button
                type="button"
                onClick={reloadCampus}
                className="px-2.5 py-1 bg-[var(--bg-muted)] border border-[var(--border-strong)] text-[var(--text-primary)] font-mono-tech uppercase cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {!loadingCampus && !searchLoading && displayedLocations.length === 0 && (
            <div className="p-4 text-xs font-mono-tech text-[var(--text-secondary)]">
              No matching campus locations found.
            </div>
          )}
          {displayedLocations.map((loc) => {
            const isSelected = selectedLocation?.id === loc.id
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedLocation(loc)}
                className={`w-full text-left px-4 py-2.5 flex items-start justify-between gap-2 cursor-pointer transition-colors duration-75 ${
                  isSelected
                    ? 'bg-[var(--bg-elevated)] border-l-2 border-[var(--accent-active)]'
                    : 'hover:bg-[var(--bg-muted)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {loc.name}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--text-secondary)] uppercase">
                    {loc.category} · {loc.building_id || loc.id}
                  </div>
                </div>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0">
                  [{loc.coordinates[0]}, {loc.coordinates[1]}]
                </span>
              </button>
            )
          })}
        </div>

        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)] space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="explore-src" className="block font-mono-tech text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                From
              </label>
              <select
                id="explore-src"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="explore-dst" className="block font-mono-tech text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                To
              </label>
              <select
                id="explore-dst"
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <MechanicalSelector
            label="Route Mode"
            value={preferences.preferredRouteType}
            onChange={(val) => updatePreference({ preferredRouteType: val })}
            options={[
              { value: 'shortest', label: 'Shortest' },
              { value: 'accessible', label: 'Accessible' },
              { value: 'minimum_hops', label: 'Min Hops' },
            ]}
          />

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.accessibleOnly}
                onChange={(e) => updatePreference({ accessibleOnly: e.target.checked })}
              />
              <Accessibility className="w-3.5 h-3.5 text-[var(--accent-success)]" />
              <span>Accessible only</span>
            </label>

            <button
              type="button"
              onClick={handleFindRoute}
              disabled={routeLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--accent-active)] text-[var(--accent-active-ink)] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <span>{routeLoading ? 'Routing...' : 'Find Route'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Right Interactive Leaflet Map Workspace */}
      <section className="lg:col-span-8 flex flex-col p-3 sm:p-4 gap-3 bg-[var(--bg-primary)]">
        <CampusMap
          locations={locations}
          graphData={graphData}
          selectedLocation={selectedLocation}
          sourceId={sourceId}
          destinationId={destinationId}
          routeResult={routeResult}
          alternatives={alternatives}
          activeRouteIndex={activeRouteIndex}
          blockedEdges={blockedEdges}
          accessibleOnly={preferences.accessibleOnly}
          onSelectLocation={(node) => setSelectedLocation(node)}
          onSelectAlternative={setActiveRouteIndex}
          onUnblockEdge={(eid) =>
            setBlockedEdges((prev) => prev.filter((id) => id !== eid))
          }
          className="flex-1 min-h-[380px] lg:min-h-[520px]"
        />

        {favMsg && (
          <div className="px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--accent-active)] text-xs font-mono-tech text-[var(--accent-active)]">
            {favMsg}
          </div>
        )}

        <LocationDetails
          location={selectedLocation}
          connectedEdges={connectedEdges}
          onSetStart={(id) => setSourceId(id)}
          onSetDestination={(id) => setDestinationId(id)}
          onNavigateHere={async (id) => {
            setDestinationId(id)
            await calculateRoute({ source: sourceId, destination: id })
            navigate('/navigate')
          }}
          onSaveFavourite={handleSaveFavourite}
          onClose={() => setSelectedLocation(null)}
        />
      </section>
    </div>
  )
}
