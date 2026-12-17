import { Fragment, useMemo } from 'react'
import L from 'leaflet'
import { Marker, Pane, Polyline, Tooltip } from 'react-leaflet'
import { PANE_Z_INDEX } from './mapStyles'
import { getEdgeLatLngs, getMidpointLatLng } from './routeGeometry'

export default function BlockedPathLayer({
  graphData,
  blockedEdges = [],
  palette,
  onUnblockEdge = null,
}) {
  const blockedSet = useMemo(() => new Set(blockedEdges), [blockedEdges])
  const nodeMap = useMemo(
    () => new Map((graphData?.nodes || []).map((n) => [n.id, n])),
    [graphData],
  )
  const edges = (graphData?.edges || []).filter(
    (e) => e.blocked || blockedSet.has(e.id),
  )

  const closureIcon = useMemo(
    () =>
      L.divIcon({
        className: 'raahi-closure-icon',
        html: `<div style="transform:translate(-50%,-50%);width:18px;height:18px;background:${palette.orange};color:#fff;border:2px solid #080d16;font-family:var(--font-mono);font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;">✕</div>`,
        iconSize: [0, 0],
      }),
    [palette.orange],
  )

  if (edges.length === 0) return null

  return (
    <Pane name="raahi-blocked" style={{ zIndex: PANE_Z_INDEX.blocked }}>
      {edges.map((edge) => {
        const positions = getEdgeLatLngs(edge, nodeMap)
        if (positions.length < 2) return null
        const mid = getMidpointLatLng(positions)
        return (
          <Fragment key={edge.id}>
            <Polyline
              positions={positions}
              pathOptions={{
                color: palette.orange,
                weight: 4,
                dashArray: '6 5',
              }}
            >
              <Tooltip sticky>
                <span className="font-mono-tech text-[11px]">
                  BLOCKED PATHWAY ({edge.id})
                </span>
              </Tooltip>
            </Polyline>
            {mid && (
              <Marker
                position={mid}
                icon={closureIcon}
                eventHandlers={{
                  click: () => {
                    if (onUnblockEdge) onUnblockEdge(edge.id)
                  },
                }}
              >
                <Tooltip direction="top">
                  <span className="font-mono-tech text-[11px]">
                    Closed: {edge.id} {onUnblockEdge ? '(click to unblock)' : ''}
                  </span>
                </Tooltip>
              </Marker>
            )}
          </Fragment>
        )
      })}
    </Pane>
  )
}
