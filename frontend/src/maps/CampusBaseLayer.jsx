import { Pane, Polygon, Tooltip } from 'react-leaflet'
import { CAMPUS_PERIMETER, DECORATIVE_ZONES } from './campusArtwork'
import { toLatLngList } from './coordinateTransform'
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
              weight: 1.2,
              dashArray: zone.type === 'parking' ? '4 4' : undefined,
              fillColor: isLawn
                ? palette.lawnFill
                : isSports
                  ? palette.sportsFill
                  : palette.buildingFill,
              fillOpacity: 0.7,
            }}
          >
            <Tooltip sticky direction="top">
              <span className="font-mono-tech text-[11px]">{zone.label} (Demo Zone)</span>
            </Tooltip>
          </Polygon>
        )
      })}
    </Pane>
  )
}
