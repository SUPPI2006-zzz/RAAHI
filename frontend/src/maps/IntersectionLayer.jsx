import { CircleMarker, Pane, Tooltip } from 'react-leaflet'
import { toLatLng } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'

export default function IntersectionLayer({
  graphData,
  showLabels = false,
  palette,
}) {
  const intersections = (graphData?.nodes || []).filter(
    (n) => n.node_type === 'intersection',
  )

  return (
    <Pane name="raahi-intersections" style={{ zIndex: PANE_Z_INDEX.markers - 10 }}>
      {intersections.map((node) => (
        <CircleMarker
          key={node.id}
          center={toLatLng(node.coordinates)}
          radius={4}
          pathOptions={{
            color: palette.cyan,
            weight: 1.5,
            fillColor: palette.bg,
            fillOpacity: 1,
          }}
        >
          <Tooltip permanent={showLabels} direction="top" offset={[0, -4]}>
            <span className="font-mono-tech text-[10px]">
              {node.id} ({node.name})
            </span>
          </Tooltip>
        </CircleMarker>
      ))}
    </Pane>
  )
}
