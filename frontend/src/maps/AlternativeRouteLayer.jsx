import { Pane, Polyline, Tooltip } from 'react-leaflet'
import { toLatLngList } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'

export default function AlternativeRouteLayer({
  alternatives = [],
  activeIndex = 0,
  palette,
  onSelectAlternative,
}) {
  if (!Array.isArray(alternatives) || alternatives.length <= 1) return null

  return (
    <Pane name="raahi-alternatives" style={{ zIndex: PANE_Z_INDEX.alternatives }}>
      {alternatives.map((route, idx) => {
        if (idx === activeIndex || !route?.route_coordinates?.length) return null
        return (
          <Polyline
            key={`alt-${idx}`}
            positions={toLatLngList(route.route_coordinates)}
            pathOptions={{
              color: palette.steel,
              weight: 3.5,
              dashArray: '6 4',
              opacity: 0.75,
            }}
            eventHandlers={{
              click: () => {
                if (onSelectAlternative) onSelectAlternative(idx)
              },
            }}
          >
            <Tooltip sticky>
              <span className="font-mono-tech text-[11px]">
                {route.route_type || `Alternative ${idx}`}: {route.distance_meters} m (click to select)
              </span>
            </Tooltip>
          </Polyline>
        )
      })}
    </Pane>
  )
}
