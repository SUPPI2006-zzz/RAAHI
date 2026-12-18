import { useMemo, useState } from 'react'
import L from 'leaflet'
import { MapContainer } from 'react-leaflet'
import HexagonalTransition from '../animations/HexagonalTransition'
import MapCrosshair from '../animations/MapCrosshair'
import ScanlineSweep from '../animations/ScanlineSweep'
import { useTheme } from '../hooks/useTheme'
import AccessibilityLayer from './AccessibilityLayer'
import AlternativeRouteLayer from './AlternativeRouteLayer'
import BlockedPathLayer from './BlockedPathLayer'
import BlueprintLayer from './BlueprintLayer'
import BuildingLayer from './BuildingLayer'
import CampusBaseLayer from './CampusBaseLayer'
import { toLatLngList } from './coordinateTransform'
import GraphLayer from './GraphLayer'
import IntersectionLayer from './IntersectionLayer'
import { DEFAULT_CENTER, DEFAULT_ZOOM, MAX_MAP_BOUNDS, MAX_ZOOM, MIN_ZOOM } from './mapBounds'
import MapControls from './MapControls'
import MapLegend from './MapLegend'
import MapModeSelector from './MapModeSelector'
import { getMapPalette } from './mapStyles'
import MapViewportController from './MapViewportController'
import PathwayLayer from './PathwayLayer'
import RouteLayer from './RouteLayer'

export default function CampusMap({
  locations = [],
  graphData = null,
  selectedLocation = null,
  sourceId = null,
  destinationId = null,
  routeResult = null,
  alternatives = [],
  activeRouteIndex = 0,
  activeInstruction = null,
  blockedEdges = [],
  accessibleOnly = false,
  replayActive = false,
  replayProgress = 0,
  followReplayCamera = true,
  onSelectLocation = null,
  onSelectAlternative = null,
  onSelectEdge = null,
  onUnblockEdge = null,
  className = '',
}) {
  const { resolvedTheme } = useTheme()
  const palette = useMemo(() => getMapPalette(resolvedTheme), [resolvedTheme])

  const [mode, setMode] = useState('campus')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showLabels, setShowLabels] = useState(true)
  const [showPathways, setShowPathways] = useState(true)
  const [showAccessibility, setShowAccessibility] = useState(false)
  const [showEdgeWeights, setShowEdgeWeights] = useState(true)
  const [showIntersections, setShowIntersections] = useState(true)

  const [fitCampusSignal, setFitCampusSignal] = useState(0)
  const [fitRouteSignal, setFitRouteSignal] = useState(0)
  const [resetSignal, setResetSignal] = useState(0)
  const [zoomDeltaSignal, setZoomDeltaSignal] = useState(null)

  const activeRoute = alternatives[activeRouteIndex] || routeResult
  const routeLatLngs = useMemo(
    () =>
      activeRoute?.route_coordinates?.length
        ? toLatLngList(activeRoute.route_coordinates)
        : null,
    [activeRoute],
  )

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-[var(--z-modal)]'
          : `relative ${className}`
      } border border-[var(--border-strong)] overflow-hidden`}
      style={{ backgroundColor: palette.bg }}
    >
      {/* Top-Right Mode Selector & Demonstration Label (clear of left drawer) */}
      <div className="absolute top-2.5 right-14 z-[900] flex flex-col items-end gap-1.5 max-w-[260px]">
        <div className="px-2.5 py-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
          Demonstration Campus · L.CRS.Simple
        </div>
        <MapModeSelector mode={mode} onChange={setMode} />
      </div>

      <ScanlineSweep triggerKey={selectedLocation?.id} />
      <HexagonalTransition modeKey={mode} />

      {/* Top-Right Compact Controls */}
      <div className="absolute top-2.5 right-2.5 z-[900]">
        <MapControls
          mode={mode}
          isFullscreen={isFullscreen}
          showLabels={showLabels}
          showPathways={showPathways}
          showAccessibility={showAccessibility}
          showEdgeWeights={showEdgeWeights}
          showIntersections={showIntersections}
          hasRoute={Boolean(routeLatLngs)}
          onZoomIn={() => setZoomDeltaSignal({ delta: 1, t: Date.now() })}
          onZoomOut={() => setZoomDeltaSignal({ delta: -1, t: Date.now() })}
          onReset={() => setResetSignal((s) => s + 1)}
          onFitCampus={() => setFitCampusSignal((s) => s + 1)}
          onFitRoute={() => setFitRouteSignal((s) => s + 1)}
          onToggleFullscreen={() => setIsFullscreen((f) => !f)}
          onToggleLabels={() => setShowLabels((v) => !v)}
          onTogglePathways={() => setShowPathways((v) => !v)}
          onToggleAccessibility={() => setShowAccessibility((v) => !v)}
          onToggleEdgeWeights={() => setShowEdgeWeights((v) => !v)}
          onToggleIntersections={() => setShowIntersections((v) => !v)}
        />
      </div>

      {/* Bottom-Left Legend */}
      <div className="absolute bottom-2.5 left-2.5 z-[900] max-w-[220px]">
        <MapLegend showAccessibility={showAccessibility} />
      </div>

      <MapContainer
        crs={L.CRS.Simple}
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomSnap={0.25}
        maxBounds={MAX_MAP_BOUNDS}
        maxBoundsViscosity={0.8}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full"
        style={{ background: palette.bg }}
      >
        <MapViewportController
          routeCoords={routeLatLngs}
          selectedLocation={selectedLocation}
          isFullscreen={isFullscreen}
          fitCampusSignal={fitCampusSignal}
          fitRouteSignal={fitRouteSignal}
          resetSignal={resetSignal}
          zoomDeltaSignal={zoomDeltaSignal}
        />
        <MapCrosshair />

        {mode === 'campus' && <CampusBaseLayer palette={palette} />}
        {mode === 'blueprint' && <BlueprintLayer palette={palette} />}

        {mode !== 'graph' && showPathways && (
          <PathwayLayer
            graphData={graphData}
            mode={mode}
            palette={palette}
            onSelectEdge={onSelectEdge}
          />
        )}

        {mode !== 'graph' && showAccessibility && (
          <AccessibilityLayer graphData={graphData} palette={palette} />
        )}

        {mode !== 'graph' && (
          <BuildingLayer
            locations={locations}
            selectedId={selectedLocation?.id}
            sourceId={sourceId}
            destinationId={destinationId}
            showLabels={showLabels}
            mode={mode}
            palette={palette}
            onSelectLocation={onSelectLocation}
          />
        )}

        {mode !== 'graph' && showIntersections && mode === 'blueprint' && (
          <IntersectionLayer
            graphData={graphData}
            showLabels={false}
            palette={palette}
          />
        )}

        {mode === 'graph' && (
          <GraphLayer
            graphData={graphData}
            showEdgeWeights={showEdgeWeights}
            showIntersectionLabels={showIntersections}
            activeEdgeIds={activeRoute?.edge_ids || []}
            blockedEdges={blockedEdges}
            palette={palette}
            onSelectNode={onSelectLocation}
          />
        )}

        <BlockedPathLayer
          graphData={graphData}
          blockedEdges={blockedEdges}
          palette={palette}
          onUnblockEdge={onUnblockEdge}
        />

        <AlternativeRouteLayer
          alternatives={alternatives}
          activeIndex={activeRouteIndex}
          palette={palette}
          onSelectAlternative={onSelectAlternative}
        />

        <RouteLayer
          routeResult={activeRoute}
          graphData={graphData}
          activeInstruction={activeInstruction}
          accessibleOnly={accessibleOnly}
          replayActive={replayActive}
          replayProgress={replayProgress}
          followReplayCamera={followReplayCamera}
          palette={palette}
        />
      </MapContainer>
    </div>
  )
}
