import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Accessibility,
  ArrowUpDown,
  Bookmark,
  CheckCircle2,
  Navigation,
  Play,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import MechanicalSelector from '../animations/MechanicalSelector'
import { useMotion } from '../hooks/useMotion'
import RouteReplay from '../animations/RouteReplay'
import TextDecode from '../animations/TextDecode'
import { useAuth } from '../hooks/useAuth'
import { useNavigation } from '../hooks/useNavigation'
import { useTheme } from '../hooks/useTheme'
import CampusMap from '../maps/CampusMap'
import RouteInstructions from '../maps/RouteInstructions'
import { apiClient } from '../services/apiClient'

export default function NavigatePage() {
  const { isAuthenticated, accessToken } = useAuth()
  const { preferences, updatePreference } = useTheme()
  const { followReplayCamera, isDocumentHidden, updateMotionSetting } = useMotion()
  const {
    locations,
    graphData,
    sourceId,
    setSourceId,
    destinationId,
    setDestinationId,
    selectedLocation,
    setSelectedLocation,
    blockedEdges,
    setBlockedEdges,
    routeResult,
    alternatives,
    activeRouteIndex,
    setActiveRouteIndex,
    routeLoading,
    routeError,
    calculateRoute,
    clearRoute,
    swapEndpoints,
  } = useNavigation()

  const [saveMessage, setSaveMessage] = useState('')
  const [activeStepIndex, setActiveStepIndex] = useState(null)

  // Route Replay state
  const [replayActive, setReplayActive] = useState(false)
  const [replayPlaying, setReplayPlaying] = useState(false)
  const [replayProgress, setReplayProgress] = useState(0)
  const [replaySpeed, setReplaySpeed] = useState(1)

  const displayedRoute = alternatives[activeRouteIndex] || routeResult
  const activeInstruction =
    activeStepIndex !== null
      ? displayedRoute?.instructions?.[activeStepIndex] || null
      : null

  // Reset replay if endpoints or route change
  useEffect(() => {
    setReplayActive(false)
    setReplayPlaying(false)
    setReplayProgress(0)
  }, [sourceId, destinationId, displayedRoute?.distance_meters])

  useEffect(() => {
    if (!replayActive || !replayPlaying || isDocumentHidden) return undefined
    const timer = window.setInterval(() => {
      setReplayProgress((prev) => {
        const next = prev + 0.015 * replaySpeed
        if (next >= 1) {
          setReplayPlaying(false)
          return 1
        }
        return next
      })
    }, 60)
    return () => window.clearInterval(timer)
  }, [replayActive, replayPlaying, replaySpeed, isDocumentHidden])

  const formatDist = (meters) => {
    if (preferences.distanceUnit === 'km') {
      return `${(meters / 1000).toFixed(3)} km`
    }
    return `${meters} m`
  }

  const toggleBlockedEdge = (edgeId) => {
    setBlockedEdges((prev) =>
      prev.includes(edgeId) ? prev.filter((id) => id !== edgeId) : [...prev, edgeId],
    )
  }

  const handleSaveRoute = async () => {
    setSaveMessage('')
    if (!isAuthenticated || !accessToken || !displayedRoute) return
    try {
      await apiClient.saveRoute(accessToken, {
        name: `${displayedRoute.building_names?.[0] || displayedRoute.source} → ${displayedRoute.building_names?.slice(-1)[0] || displayedRoute.destination}`,
        source_location_id: displayedRoute.source,
        destination_location_id: displayedRoute.destination,
        accessible_only: Boolean(displayedRoute.accessible_only),
        algorithm: displayedRoute.algorithm || 'Dijkstra',
        distance_meters: displayedRoute.distance_meters,
        estimated_time_seconds: displayedRoute.estimated_time_seconds,
        path_node_ids: displayedRoute.path,
      })
      setSaveMessage('Route saved to your account.')
    } catch (err) {
      setSaveMessage(err.message || 'Unable to save route.')
    }
  }

  const stepCount = displayedRoute?.instructions?.length || 1

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Route Planning</h1>
          <p className="font-mono-tech text-xs text-[var(--text-secondary)]">
            DIJKSTRA SHORTEST PATH · YEN&apos;S ALTERNATIVES · SIMULATED JOURNEY PREVIEW
          </p>
        </div>
        {displayedRoute && (
          <div className="font-mono-tech text-xs px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-strong)]">
            DISTANCE:{' '}
            <TextDecode
              text={formatDist(displayedRoute.distance_meters)}
              className="text-[var(--accent-active)] font-semibold"
            />
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <div className="space-y-3">
            <div>
              <label htmlFor="nav-source" className="block font-mono-tech text-[11px] uppercase text-[var(--text-secondary)] mb-1">
                Starting Location
              </label>
              <select
                id="nav-source"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={swapEndpoints}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>Swap</span>
              </button>
            </div>

            <div>
              <label htmlFor="nav-dest" className="block font-mono-tech text-[11px] uppercase text-[var(--text-secondary)] mb-1">
                Destination
              </label>
              <select
                id="nav-dest"
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <MechanicalSelector
            label="Route Preference"
            value={preferences.preferredRouteType}
            onChange={(val) => updatePreference({ preferredRouteType: val })}
            options={[
              { value: 'shortest', label: 'Shortest' },
              { value: 'accessible', label: 'Accessible' },
              { value: 'minimum_hops', label: 'Min Hops' },
            ]}
          />

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.accessibleOnly}
              onChange={(e) => updatePreference({ accessibleOnly: e.target.checked })}
            />
            <Accessibility className="w-4 h-4 text-[var(--accent-success)]" />
            <span>Strictly verified accessible pathways only</span>
          </label>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[11px] uppercase text-[var(--text-secondary)]">
                Temporary Blocked Pathways
              </span>
              {blockedEdges.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBlockedEdges([])}
                  className="font-mono-tech text-[10px] uppercase text-[var(--accent-active)] hover:underline cursor-pointer"
                >
                  Reset ({blockedEdges.length})
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['e02', 'e14', 'e19', 'e24'].map((eid) => {
                const blocked = blockedEdges.includes(eid)
                return (
                  <button
                    key={eid}
                    type="button"
                    onClick={() => toggleBlockedEdge(eid)}
                    className={`px-2.5 py-1 text-xs font-mono-tech border cursor-pointer ${
                      blocked
                        ? 'bg-[var(--accent-warning)] text-[var(--accent-warning-ink)] border-[var(--accent-warning)] font-semibold'
                        : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {blocked ? `BLOCKED: ${eid}` : `Block ${eid}`}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setActiveStepIndex(null)
                calculateRoute()
              }}
              disabled={routeLoading}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 bg-[var(--accent-active)] text-[var(--accent-active-ink)] text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Navigation className="w-4 h-4" />
              <span>{routeLoading ? 'Calculating...' : 'Find Route'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveStepIndex(null)
                clearRoute()
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[var(--bg-muted)] border border-[var(--border-strong)] text-xs font-mono-tech uppercase text-[var(--text-secondary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          {routeError && (
            <div role="alert" className="p-3 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs text-[var(--accent-warning)] flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{routeError}</span>
            </div>
          )}
        </section>

        <section className="lg:col-span-8 space-y-4">
          <CampusMap
            locations={locations}
            graphData={graphData}
            selectedLocation={selectedLocation}
            sourceId={sourceId}
            destinationId={destinationId}
            routeResult={routeResult}
            alternatives={alternatives}
            activeRouteIndex={activeRouteIndex}
            activeInstruction={activeInstruction}
            blockedEdges={blockedEdges}
            accessibleOnly={preferences.accessibleOnly}
            replayActive={replayActive}
            replayProgress={replayProgress}
            followReplayCamera={followReplayCamera}
            onSelectLocation={setSelectedLocation}
            onSelectAlternative={(idx) => {
              setActiveRouteIndex(idx)
              setActiveStepIndex(null)
            }}
            onSelectEdge={(edge) => toggleBlockedEdge(edge.id)}
            onUnblockEdge={(eid) =>
              setBlockedEdges((prev) => prev.filter((id) => id !== eid))
            }
            className="h-[340px] sm:h-[400px]"
          />

          {replayActive && displayedRoute && (
            <RouteReplay
              routeResult={displayedRoute}
              progress={replayProgress}
              playing={replayPlaying}
              speed={replaySpeed}
              followCamera={followReplayCamera}
              onPlayPause={() => {
                if (replayProgress >= 1) setReplayProgress(0)
                setReplayPlaying((p) => !p)
              }}
              onRestart={() => {
                setReplayProgress(0)
                setReplayPlaying(true)
              }}
              onPrevStep={() => {
                setReplayPlaying(false)
                setReplayProgress((p) => Math.max(0, p - 1 / stepCount))
              }}
              onNextStep={() => {
                setReplayPlaying(false)
                setReplayProgress((p) => Math.min(1, p + 1 / stepCount))
              }}
              onChangeSpeed={setReplaySpeed}
              onToggleFollow={(val) => updateMotionSetting({ followReplayCamera: val })}
              onExit={() => {
                setReplayActive(false)
                setReplayPlaying(false)
                setReplayProgress(0)
              }}
            />
          )}

          {displayedRoute && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 border-b border-[var(--border-subtle)] pb-4 font-mono-tech">
                <div>
                  <div className="text-[10px] uppercase text-[var(--text-muted)]">Distance</div>
                  <div className="text-lg font-bold text-[var(--accent-active)]">
                    {formatDist(displayedRoute.distance_meters)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[var(--text-muted)]">Est. Walking Time</div>
                  <div className="text-lg font-bold text-[var(--text-primary)]">
                    ~{Math.ceil(displayedRoute.estimated_time_seconds / 60)} min
                    <span className="text-xs text-[var(--text-secondary)] ml-1">
                      ({Math.round(displayedRoute.estimated_time_seconds)}s)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[var(--text-muted)]">Segments</div>
                  <div className="text-lg font-bold text-[var(--accent-success)]">
                    {displayedRoute.connections_count ?? displayedRoute.segment_count}
                  </div>
                </div>
              </div>

              {alternatives.length > 1 && (
                <div className="space-y-1.5">
                  <div className="font-mono-tech text-[11px] uppercase text-[var(--text-secondary)]">
                    Available Routes ({alternatives.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {alternatives.map((alt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setActiveRouteIndex(idx)
                          setActiveStepIndex(null)
                        }}
                        className={`p-2.5 text-left border cursor-pointer ${
                          idx === activeRouteIndex
                            ? 'bg-[var(--bg-elevated)] border-[var(--accent-active)]'
                            : 'bg-[var(--bg-muted)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="font-mono-tech text-[10px] uppercase text-[var(--text-secondary)]">
                          {alt.route_type || `Route ${idx + 1}`}
                        </div>
                        <div className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                          {formatDist(alt.distance_meters)}
                        </div>
                        {alt.additional_distance_meters > 0 && (
                          <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                            +{alt.additional_distance_meters} m
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                {!replayActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setReplayActive(true)
                      setReplayProgress(0)
                      setReplayPlaying(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--accent-success)] text-[var(--accent-success-ink)] text-xs font-mono-tech uppercase font-semibold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Preview Journey</span>
                  </button>
                )}

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleSaveRoute}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-muted)] border border-[var(--border-strong)] text-xs font-mono-tech uppercase text-[var(--accent-active)] cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save Route</span>
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="text-xs font-mono-tech text-[var(--accent-active)] hover:underline"
                  >
                    Sign in to save route →
                  </Link>
                )}
              </div>

              {saveMessage && (
                <div className="p-2 bg-[var(--bg-muted)] border border-[var(--accent-success)] text-xs text-[var(--accent-success)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <RouteInstructions
                instructions={displayedRoute.instructions || []}
                activeStepIndex={activeStepIndex}
                onSelectStep={setActiveStepIndex}
                onResetSteps={() => setActiveStepIndex(null)}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
