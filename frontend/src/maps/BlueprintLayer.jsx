import { useMemo } from 'react'
import { Pane, Polygon, Polyline } from 'react-leaflet'
import { CAMPUS_PERIMETER } from './campusArtwork'
import { toLatLngList } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'

export default function BlueprintLayer({ palette }) {
  const gridLines = useMemo(() => {
    const lines = []
    for (let x = 50; x <= 600; x += 50) {
      lines.push(toLatLngList([[x, 30], [x, 430]]))
    }
    for (let y = 50; y <= 400; y += 50) {
      lines.push(toLatLngList([[20, y], [590, y]]))
    }
    return lines
  }, [])

  return (
    <Pane name="raahi-blueprint" style={{ zIndex: PANE_Z_INDEX.blueprint }}>
      <Polygon
        positions={toLatLngList(CAMPUS_PERIMETER)}
        pathOptions={{
          color: palette.cyan,
          weight: 1.5,
          fillColor: palette.bg,
          fillOpacity: 0.95,
          interactive: false,
        }}
      />
      {gridLines.map((pts, idx) => (
        <Polyline
          key={idx}
          positions={pts}
          pathOptions={{
            color: palette.cyan,
            weight: 0.6,
            opacity: 0.2,
            interactive: false,
          }}
        />
      ))}
    </Pane>
  )
}
