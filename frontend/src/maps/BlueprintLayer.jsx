import { useMemo } from 'react'
import L from 'leaflet'
import { Marker, Pane, Polygon, Polyline } from 'react-leaflet'
import { CAMPUS_PERIMETER } from './campusArtwork'
import { toLatLng, toLatLngList } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'

export default function BlueprintLayer({ palette }) {
  const { majorLines, ticks } = useMemo(() => {
    const lines = []
    const tickLabels = []
    for (let x = 50; x <= 600; x += 50) {
      lines.push(toLatLngList([[x, 30], [x, 435]]))
      tickLabels.push({ pos: toLatLng([x, 26]), text: `${x}m` })
    }
    for (let y = 50; y <= 400; y += 50) {
      lines.push(toLatLngList([[15, y], [595, y]]))
      tickLabels.push({ pos: toLatLng([12, y]), text: `${y}m` })
    }
    return { majorLines: lines, ticks: tickLabels }
  }, [])

  return (
    <Pane name="raahi-blueprint" style={{ zIndex: PANE_Z_INDEX.blueprint }}>
      <Polygon
        positions={toLatLngList(CAMPUS_PERIMETER)}
        pathOptions={{
          color: palette.cyan,
          weight: 1.8,
          dashArray: '8 4',
          fillColor: palette.bg,
          fillOpacity: 0.98,
          interactive: false,
        }}
      />
      {majorLines.map((pts, idx) => (
        <Polyline
          key={idx}
          positions={pts}
          pathOptions={{
            color: palette.cyan,
            weight: 0.65,
            opacity: 0.22,
            interactive: false,
          }}
        />
      ))}
      {ticks.map((tk, idx) => (
        <Marker
          key={`tk-${idx}`}
          position={tk.pos}
          interactive={false}
          icon={L.divIcon({
            className: 'raahi-bp-tick',
            html: `<span style="font-family:var(--font-mono);font-size:9px;color:${palette.cyan};opacity:0.55;">${tk.text}</span>`,
            iconSize: [0, 0],
          })}
        />
      ))}
    </Pane>
  )
}
