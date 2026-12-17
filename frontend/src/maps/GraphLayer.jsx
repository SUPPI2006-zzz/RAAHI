import { Fragment, useMemo } from 'react'
import L from 'leaflet'
import { CircleMarker, Marker, Pane, Polyline, Tooltip } from 'react-leaflet'
import { toLatLng } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'
import { getEdgeLatLngs, getMidpointLatLng } from './routeGeometry'

export default function GraphLayer({
  graphData,
  showEdgeWeights = true,
  showIntersectionLabels = true,
  visitedNodeIds = [],
  currentNodeId = null,
  activeEdgeIds = [],
  blockedEdges = [],
  palette,
  onSelectNode = null,
}) {
  const nodes = useMemo(() => graphData?.nodes || [], [graphData])
  const edges = useMemo(() => graphData?.edges || [], [graphData])
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const visitedSet = useMemo(() => new Set(visitedNodeIds), [visitedNodeIds])
  const activeEdgeSet = useMemo(() => new Set(activeEdgeIds), [activeEdgeIds])
  const blockedSet = useMemo(() => new Set(blockedEdges), [blockedEdges])

  return (
    <>
      <Pane name="raahi-graph-edges" style={{ zIndex: PANE_Z_INDEX.pathways + 10 }}>
        {edges.map((edge) => {
          const pts = getEdgeLatLngs(edge, nodeMap)
          if (pts.length < 2) return null
          const isBlocked = edge.blocked || blockedSet.has(edge.id)
          const isActive = activeEdgeSet.has(edge.id)
          const mid = getMidpointLatLng(pts)

          const color = isBlocked
            ? palette.orange
            : isActive
              ? palette.cyan
              : palette.steel

          return (
            <Fragment key={`ge-${edge.id}`}>
              <Polyline
                positions={pts}
                pathOptions={{
                  color,
                  weight: isActive ? 4 : 2,
                  dashArray: isBlocked
                    ? '5 4'
                    : edge.bidirectional === false
                      ? '7 4'
                      : undefined,
                }}
              >
                <Tooltip sticky>
                  <span className="font-mono-tech text-[11px]">
                    {edge.id}: {edge.source} {edge.bidirectional ? '↔' : '→'}{' '}
                    {edge.destination} ({edge.distance}m)
                  </span>
                </Tooltip>
              </Polyline>

              {showEdgeWeights && mid && (
                <Marker
                  position={mid}
                  interactive={false}
                  icon={L.divIcon({
                    className: 'raahi-weight-label',
                    html: `<span style="transform:translate(-50%,-50%);display:inline-block;padding:0 3px;background:${palette.bg};border:1px solid ${palette.campusPerimeter};color:${isBlocked ? palette.orange : palette.textMuted};font-family:var(--font-mono);font-size:9px;white-space:nowrap;">${edge.distance}m${edge.bidirectional === false ? ' →' : ''}</span>`,
                    iconSize: [0, 0],
                  })}
                />
              )}
            </Fragment>
          )
        })}
      </Pane>

      <Pane name="raahi-graph-nodes" style={{ zIndex: PANE_Z_INDEX.markers + 10 }}>
        {nodes.map((node) => {
          const isCurrent = node.id === currentNodeId
          const isVisited = visitedSet.has(node.id)
          const isIntersection = node.node_type === 'intersection'

          return (
            <CircleMarker
              key={`gn-${node.id}`}
              center={toLatLng(node.coordinates)}
              radius={isCurrent ? 8 : isIntersection ? 4.5 : 6.5}
              pathOptions={{
                color: isCurrent
                  ? palette.cyan
                  : isVisited
                    ? palette.mint
                    : palette.textMuted,
                weight: 2,
                fillColor: isCurrent ? palette.cyan : palette.bg,
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: () => {
                  if (onSelectNode) onSelectNode(node)
                },
              }}
            >
              <Tooltip
                permanent={!isIntersection || showIntersectionLabels}
                direction="top"
                offset={[0, -6]}
              >
                <span className="font-mono-tech text-[9px]">{node.id}</span>
              </Tooltip>
            </CircleMarker>
          )
        })}
      </Pane>
    </>
  )
}
