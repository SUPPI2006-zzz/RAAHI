import { Circle, Pane, Polygon, Polyline, Tooltip } from 'react-leaflet'
import {
  CAMPUS_PERIMETER,
  DECORATIVE_TREES,
  DECORATIVE_ZONES,
  PARKING_LANES,
} from './campusArtwork'
import { toLatLng, toLatLngList } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'

export default function CampusBaseLayer({ palette }) {
  return (
    <Pane name="raahi-base" style={{ zIndex: PANE_Z_INDEX.base }}>
      <Polygon
        positions={toLatLngList(CAMPUS_PERIMETER)}
        pathOptions={{
          color: palette.campusPerimeter,
          weight: 2,
          fillColor: palette.campusFill,
          fillOpacity: 1,
          interactive: false,
        }}
      />

      {DECORATIVE_ZONES.map((zone) => {
        const isLawn = zone.type === 'lawn'
        const isSports = zone.type === 'sports' || zone.type === 'court'
        return (
          <Polygon
            key={zone.id}
            positions={toLatLngList(zone.polygon)}
            pathOptions={{
              color: isLawn
                ? palette.lawnStroke
                : isSports
                  ? palette.cyan
                  : palette.steel,
              weight: 1.3,
              dashArray: zone.type === 'parking' ? '4 4' : undefined,
              fillColor: isLawn
                ? palette.lawnFill
                : isSports
                  ? palette.sportsFill
                  : palette.buildingFill,
              fillOpacity: 0.78,
            }}
          >
            <Tooltip sticky direction="top">
              <span className="font-mono-tech text-[11px]">{zone.label} (Demo Zone)</span>
            </Tooltip>
          </Polygon>
        )
      })}

      {/* Athletics inner field & basketball court center circle */}
      <Circle
        center={toLatLng([547, 242])}
        radius={22}
        pathOptions={{
          color: palette.mint,
          weight: 1.2,
          fillOpacity: 0.08,
          interactive: false,
        }}
      />
      <Circle
        center={toLatLng([532, 167])}
        radius={7}
        pathOptions={{
          color: palette.orange,
          weight: 1.2,
          fillOpacity: 0,
          interactive: false,
        }}
      />

      {/* Parking bay lanes */}
      {PARKING_LANES.map((lane, idx) => (
        <Polyline
          key={`lane-${idx}`}
          positions={toLatLngList(lane)}
          pathOptions={{
            color: palette.steel,
            weight: 1,
            opacity: 0.45,
            interactive: false,
          }}
        />
      ))}

      {/* Landscaped trees */}
      {DECORATIVE_TREES.map((pt, idx) => (
        <Circle
          key={`tree-${idx}`}
          center={toLatLng(pt)}
          radius={5.5}
          pathOptions={{
            color: palette.lawnStroke,
            weight: 1,
            fillColor: palette.mint,
            fillOpacity: 0.18,
            interactive: false,
          }}
        />
      ))}
    </Pane>
  )
}
