import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Accessibility,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Search,
  X,
} from 'lucide-react'
import MechanicalSelector from '../animations/MechanicalSelector'
import { useAuth } from '../hooks/useAuth'
import { useNavigation } from '../hooks/useNavigation'
import { useTheme } from '../hooks/useTheme'
import CampusMap from '../maps/CampusMap'
import LocationDetails from '../maps/LocationDetails'
import { apiClient } from '../services/apiClient'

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
  const [drawerOpen, setDrawerOpen] = useState(true)
  const [mobileSnap, setMobileSnap] = useState('collapsed') // collapsed | half | expanded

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

  const snapHeightClass =
    mobileSnap === 'expanded'
      ? 'h-[72vh]'
      : mobileSnap === 'half'
        ? 'h-[42vh]'
        : 'h-[124px]'

  return (
    <div className="relative h-[calc(100vh-var(--topbar-height)-var(--mobile-nav-height))] lg:h-screen w-full overflow-hidden bg-[var(--bg-primary)]">
      {/* Full-Viewport Interactive Leaflet Campus Map */}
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
        onSelectLocation={(node) => {
          setSelectedLocation(node)
          if (window.innerWidth < 1024 && mobileSnap === 'collapsed') {
            setMobileSnap('half')
          }
        }}
        onSelectAlternative={setActiveRouteIndex}
        onUnblockEdge={(eid) =>
          setBlockedEdges((prev) => prev.filter((id) => id !== eid))
        }
        className="w-full h-full border-0"
      />

      {/* Desktop Floating Opaque Search & Directory Drawer */}
      <aside
        aria-label="Campus Explorer"
        className={`hidden lg:flex flex-col absolute top-3.5 left-3.5 bottom-3.5 z-[920] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-[var(--shadow-lg)] overflow-hidden transition-[width] duration-200 ${
          drawerOpen ? 'w-[344px]' : 'w-[48px]'
        }`}
      >
        {!drawerOpen ? (
          <button
            type="button"
            aria-label="Expand explorer drawer"
            onClick={() => setDrawerOpen(true)}
            className="w-full h-full flex items-center justify-center text-[var(--text-primary)] hover:text-[var(--accent-active)] cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        ) : (
          <>
            <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-base font-bold">Explore Campus</h1>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {locations.length} places
                  </span>
                  <button
                    type="button"
                    aria-label="Collapse explorer drawer"
                    onClick={() => setDrawerOpen(false)}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search campus buildings"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search CSE, Library, Canteen..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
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
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border shrink-0 cursor-pointer transition-colors ${
                    activeCategory === 'all'
                      ? 'bg-[var(--accent-active)] text-[#04101d] border-[var(--accent-active)] font-semibold'
                      : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.category}
                    type="button"
                    onClick={() => setActiveCategory(cat.category)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium capitalize border shrink-0 cursor-pointer transition-colors ${
                      activeCategory === cat.category
                        ? 'bg-[var(--accent-active)] text-[#04101d] border-[var(--accent-active)] font-semibold'
                        : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cat.category} ({cat.count})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {loadingCampus && (
                <div className="p-4 text-xs text-[var(--text-secondary)]">
                  Loading demonstration campus locations...
                </div>
              )}
              {campusError && (
                <div className="p-4 text-xs text-[var(--accent-warning)] space-y-2">
                  <div>{campusError}</div>
                  <button
                    type="button"
                    onClick={reloadCampus}
                    className="px-2.5 py-1 bg-[var(--bg-muted)] border border-[var(--border-strong)] text-[var(--text-primary)] font-medium cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}
              {!loadingCampus && !searchLoading && displayedLocations.length === 0 && (
                <div className="p-4 text-xs text-[var(--text-secondary)]">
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
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors duration-75 ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] border-l-2 border-[var(--accent-active)]'
                        : 'hover:bg-[var(--bg-muted)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {loc.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] capitalize">
                        {loc.category}
                        {loc.building_id ? ` · ${loc.building_id}` : ''}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="p-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)] space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="explore-src" className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    From
                  </label>
                  <select
                    id="explore-src"
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="explore-dst" className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    To
                  </label>
                  <select
                    id="explore-dst"
                    value={destinationId}
                    onChange={(e) => setDestinationId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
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
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.accessibleOnly}
                    onChange={(e) => updatePreference({ accessibleOnly: e.target.checked })}
                  />
                  <Accessibility className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                  <span>Accessible</span>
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
          </>
        )}
      </aside>

      {/* Desktop Bottom-Right Docked Building Details */}
      {selectedLocation && (
        <div className="hidden lg:block absolute bottom-3 right-14 z-[920] w-[380px]">
          {favMsg && (
            <div className="mb-2 px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--accent-active)] text-xs text-[var(--accent-active)]">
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
        </div>
      )}

      {/* Mobile Deterministic Snap Bottom Sheet */}
      <section
        aria-label="Mobile Campus Explorer Sheet"
        className={`lg:hidden fixed inset-x-0 bottom-[var(--mobile-nav-height)] z-[920] bg-[var(--bg-surface)] border-t border-[var(--border-strong)] flex flex-col transition-[height] duration-150 ${snapHeightClass}`}
      >
        <div className="px-3 py-2 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              setMobileSnap((s) =>
                s === 'collapsed' ? 'half' : s === 'half' ? 'expanded' : 'collapsed',
              )
            }
            className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            {mobileSnap === 'expanded' ? (
              <ChevronDown className="w-4 h-4 text-[var(--accent-active)]" />
            ) : (
              <ChevronUp className="w-4 h-4 text-[var(--accent-active)]" />
            )}
            <span>
              {selectedLocation ? selectedLocation.name : `Explore Campus (${locations.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleFindRoute}
            className="px-3 py-1 bg-[var(--accent-active)] text-[var(--accent-active-ink)] text-xs font-semibold"
          >
            Find Route
          </button>
        </div>

        <div className="p-3 overflow-y-auto space-y-3 flex-1">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search campus buildings mobile"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                if (mobileSnap === 'collapsed') setMobileSnap('half')
              }}
              placeholder="Search buildings..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          {selectedLocation && (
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
          )}

          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)]">
            {displayedLocations.slice(0, 12).map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedLocation(loc)}
                className="w-full text-left px-3 py-2 text-xs flex justify-between"
              >
                <span className="font-medium">{loc.name}</span>
                <span className="text-[var(--text-secondary)] capitalize">{loc.category}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
