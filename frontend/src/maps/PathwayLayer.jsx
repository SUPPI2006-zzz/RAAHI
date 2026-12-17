import { useMemo } from 'react'
import { Pane, Polyline, Tooltip } from 'react-leaflet'
import { PANE_Z_INDEX } from './mapStyles'
import { getEdgeLatLngs } from './routeGeometry'

export default function PathwayLayer({
  graphData,
  mode = 'campus',
  palette,
  onSelectEdge = null,
}) {
  const nodeMap = useMemo(
    () => new Map((graphData?.nodes || []).map((n) => [n.id, n])),
    [graphData],
  )
  const edges = graphData?.edges || []

  return (
    <Pane name="raahi-pathways" style={{ zIndex: PANE_Z_INDEX.pathways }}>
      {edges.map((edge) => {
        const positions = getEdgeLatLngs(edge, nodeMap)
        if (positions.length < 2) return null
        const isStairs = edge.pathway_type === 'stairs'
        const isCorridor = edge.pathway_type === 'covered_corridor'
        const isOneWay = edge.bidirectional === false

        return (
          <Polyline
            key={edge.id}
            positions={positions}
            pathOptions={{
              color:
                mode === 'blueprint'
                  ? palette.cyan
                  : isCorridor
                    ? palette.pathwayCorridor
                    : palette.pathwayStroke,
              weight: isCorridor ? 3.2 : 2.2,
              opacity: mode === 'blueprint' ? 0.55 : 0.85,
              dashArray: isStairs ? '4 4' : isOneWay ? '8 4' : undefined,
            }}
            eventHandlers={{
              click: () => {
                if (onSelectEdge) onSelectEdge(edge)
              },
            }}
          >
            <Tooltip sticky>
              <span className="font-mono-tech text-[11px]">
                {edge.id} · {edge.pathway_type} · {edge.distance}m
                {isOneWay ? ' (one-way)' : ''}
              </span>
            </Tooltip>
          </Polyline>
        )
      })}
    </Pane>
  )
}
