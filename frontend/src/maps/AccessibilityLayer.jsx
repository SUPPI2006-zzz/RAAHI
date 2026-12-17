import { useMemo } from 'react'
import { Pane, Polyline, Tooltip } from 'react-leaflet'
import { PANE_Z_INDEX } from './mapStyles'
import { getEdgeLatLngs } from './routeGeometry'

export default function AccessibilityLayer({ graphData, palette }) {
  const nodeMap = useMemo(
    () => new Map((graphData?.nodes || []).map((n) => [n.id, n])),
    [graphData],
  )
  const edges = graphData?.edges || []

  return (
    <Pane name="raahi-accessibility" style={{ zIndex: PANE_Z_INDEX.accessibility }}>
      {edges.map((edge) => {
        const positions = getEdgeLatLngs(edge, nodeMap)
        if (positions.length < 2) return null

        const isUnknown = edge.accessible === null || edge.accessible === undefined
        const isInaccessible =
          edge.accessible === false ||
          edge.pathway_type === 'stairs' ||
          edge.pathway_type === 'inaccessible_shortcut'

        let color = palette.mint
        let label = `Verified Accessible (${edge.pathway_type})`
        let dashArray

        if (isInaccessible) {
          color = palette.orange
          label = `Inaccessible (${edge.pathway_type})`
          dashArray = '4 4'
        } else if (isUnknown) {
          color = palette.steel
          label = `Unverified Accessibility (${edge.pathway_type})`
          dashArray = '2 5'
        }

        return (
          <Polyline
            key={`acc-${edge.id}`}
            positions={positions}
            pathOptions={{
              color,
              weight: edge.pathway_type === 'ramp' ? 4.5 : 3,
              dashArray,
              opacity: 0.9,
            }}
          >
            <Tooltip sticky>
              <span className="font-mono-tech text-[11px]">{label}</span>
            </Tooltip>
          </Polyline>
        )
      })}
    </Pane>
  )
}
