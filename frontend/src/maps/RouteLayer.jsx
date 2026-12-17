import { useEffect } from 'react'
import L from 'leaflet'
import { Marker, Pane, Polyline, Tooltip, useMap } from 'react-leaflet'
import DirectionalChevrons from '../animations/DirectionalChevrons'
import MarchingRoute from '../animations/MarchingRoute'
import { interpolateAlongRoute } from '../animations/routeReplayUtils'
import { toLatLngList } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'
import { getInstructionSegmentLatLngs } from './routeGeometry'

function ReplayMarker({ positions, progress, followCamera, palette }) {
  const map = useMap()
  const pos = interpolateAlongRoute(positions, progress)

  useEffect(() => {
    if (followCamera && pos) {
      map.panTo(pos, { animate: false })
    }
  }, [map, pos, followCamera])

  if (!pos) return null

  return (
    <Marker
      position={pos}
      icon={L.divIcon({
        className: 'raahi-replay-marker',
        html: `<div style="transform:translate(-50%,-50%);width:16px;height:16px;background:${palette.mint};border:2px solid ${palette.bg};outline:2px solid ${palette.cyan};"></div>`,
        iconSize: [0, 0],
      })}
    >
      <Tooltip permanent direction="top" offset={[0, -10]}>
        <span className="font-mono-tech text-[10px]">SIMULATED PREVIEW</span>
      </Tooltip>
    </Marker>
  )
}

export default function RouteLayer({
  routeResult,
  graphData,
  activeInstruction = null,
  accessibleOnly = false,
  replayActive = false,
  replayProgress = 0,
  followReplayCamera = true,
  palette,
}) {
  if (!routeResult?.route_coordinates?.length) return null

  const positions = toLatLngList(routeResult.route_coordinates)
  const routeColor =
    accessibleOnly || routeResult.accessible_only ? palette.mint : palette.cyan
  const segmentPositions = activeInstruction
    ? getInstructionSegmentLatLngs(activeInstruction, graphData)
    : []

  return (
    <Pane name="raahi-route" style={{ zIndex: PANE_Z_INDEX.route }}>
      {/* Outer contrast casing */}
      <Polyline
        positions={positions}
        pathOptions={{
          color: palette.bg,
          weight: 8,
          opacity: 0.85,
          interactive: false,
        }}
      />
      {/* Continuous solid route underneath */}
      <Polyline
        positions={positions}
        pathOptions={{
          color: routeColor,
          weight: 4.5,
          opacity: 1,
        }}
      >
        <Tooltip sticky>
          <span className="font-mono-tech text-[11px]">
            {routeResult.algorithm}: {routeResult.distance_meters} m (~
            {Math.round(routeResult.estimated_time_seconds)}s)
          </span>
        </Tooltip>
      </Polyline>

      {/* Directional route pattern (Marching Dashes or Directional Chevrons) */}
      <MarchingRoute positions={positions} color={palette.textPrimary} />
      <DirectionalChevrons positions={positions} color={routeColor} />

      {/* Highlighted segment when inspecting a specific turn-by-turn instruction */}
      {segmentPositions.length >= 2 && (
        <Polyline
          positions={segmentPositions}
          pathOptions={{
            color: palette.orange,
            weight: 6.5,
            opacity: 1,
          }}
        />
      )}

      {replayActive && (
        <ReplayMarker
          positions={positions}
          progress={replayProgress}
          followCamera={followReplayCamera}
          palette={palette}
        />
      )}
    </Pane>
  )
}
