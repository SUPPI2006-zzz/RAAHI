import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import { Marker, Pane, Polyline, Tooltip, useMap } from 'react-leaflet'
import DirectionalChevrons from '../animations/DirectionalChevrons'
import MarchingRoute from '../animations/MarchingRoute'
import { MOTION_TIMINGS } from '../animations/motionConfig'
import { interpolateAlongRoute } from '../animations/routeReplayUtils'
import { useMotion } from '../hooks/useMotion'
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
        html: `<div style="position:relative;transform:translate(-50%,-50%);"><div class="raahi-radar-ring" style="position:absolute;top:50%;left:50%;width:24px;height:24px;border:1.5px solid ${palette.mint};border-radius:9999px;"></div><div style="width:16px;height:16px;background:${palette.mint};border:2px solid ${palette.bg};outline:2px solid ${palette.cyan};"></div></div>`,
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
  const primaryRef = useRef(null)
  const { shouldAnimateFunctional } = useMotion()

  const positions = useMemo(
    () =>
      routeResult?.route_coordinates?.length
        ? toLatLngList(routeResult.route_coordinates)
        : [],
    [routeResult],
  )

  // E. Route Construction progressive draw on new route
  useEffect(() => {
    const layer = primaryRef.current
    if (!layer || !shouldAnimateFunctional || positions.length < 2) return undefined
    const el = layer.getElement?.()
    if (!el || typeof el.getTotalLength !== 'function') return undefined

    const totalLen = el.getTotalLength()
    if (!totalLen) return undefined

    el.style.strokeDasharray = `${totalLen}`
    el.style.strokeDashoffset = `${totalLen}`
    el.style.transition = `stroke-dashoffset ${MOTION_TIMINGS.routeDrawMs}ms cubic-bezier(0.2, 0.85, 0.25, 1)`

    const raf = window.requestAnimationFrame(() => {
      el.style.strokeDashoffset = '0'
    })
    const cleanup = window.setTimeout(() => {
      el.style.strokeDasharray = ''
      el.style.strokeDashoffset = ''
      el.style.transition = ''
    }, MOTION_TIMINGS.routeDrawMs + 50)

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(cleanup)
    }
  }, [positions, shouldAnimateFunctional])

  if (positions.length === 0) return null

  const routeColor =
    accessibleOnly || routeResult.accessible_only ? palette.mint : palette.cyan
  const segmentPositions = activeInstruction
    ? getInstructionSegmentLatLngs(activeInstruction, graphData)
    : []

  // Completed vs remaining split during Route Replay
  const splitIdx = Math.max(
    1,
    Math.min(positions.length - 1, Math.floor(replayProgress * (positions.length - 1))),
  )
  const replayHead = replayActive ? interpolateAlongRoute(positions, replayProgress) : null
  const completedPositions =
    replayActive && replayHead ? [...positions.slice(0, splitIdx), replayHead] : []

  return (
    <Pane name="raahi-route" style={{ zIndex: PANE_Z_INDEX.route }}>
      <Polyline
        positions={positions}
        pathOptions={{
          color: palette.bg,
          weight: 8.5,
          opacity: 0.9,
          interactive: false,
        }}
      />
      <Polyline
        ref={primaryRef}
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

      {completedPositions.length >= 2 && (
        <Polyline
          positions={completedPositions}
          pathOptions={{
            color: palette.mint,
            weight: 5,
            opacity: 1,
            interactive: false,
          }}
        />
      )}

      <MarchingRoute positions={positions} color={palette.textPrimary} />
      <DirectionalChevrons positions={positions} color={routeColor} />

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
