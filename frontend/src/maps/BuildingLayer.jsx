import { Pane, Polygon } from 'react-leaflet'
import { getBuildingFootprint } from './campusArtwork'
import { toLatLngList } from './coordinateTransform'
import { PANE_Z_INDEX } from './mapStyles'
import LocationMarker from './LocationMarker'

export default function BuildingLayer({
  locations,
  selectedId,
  sourceId,
  destinationId,
  showLabels = true,
  mode = 'campus',
  palette,
  onSelectLocation,
}) {
  const buildings = (locations || []).filter((l) => l.node_type !== 'intersection')

  return (
    <>
      <Pane name="raahi-buildings" style={{ zIndex: PANE_Z_INDEX.buildings }}>
        {buildings.map((loc) => {
          const isSelected = loc.id === selectedId
          const isSource = loc.id === sourceId
          const isDestination = loc.id === destinationId
          const stroke = isSource
            ? palette.mint
            : isDestination
              ? palette.orange
              : isSelected
                ? palette.cyan
                : mode === 'blueprint'
                  ? palette.cyan
                  : palette.buildingStroke

          return (
            <Polygon
              key={loc.id}
              positions={toLatLngList(getBuildingFootprint(loc))}
              pathOptions={{
                color: stroke,
                weight: isSelected || isSource || isDestination ? 2.2 : 1.3,
                fillColor: mode === 'blueprint' ? palette.bg : palette.buildingFill,
                fillOpacity: mode === 'blueprint' ? 0.6 : 0.92,
              }}
              eventHandlers={{
                click: () => {
                  if (onSelectLocation) onSelectLocation(loc)
                },
              }}
            />
          )
        })}
      </Pane>

      <Pane name="raahi-markers" style={{ zIndex: PANE_Z_INDEX.markers }}>
        {buildings.map((loc) => (
          <LocationMarker
            key={`m-${loc.id}`}
            location={loc}
            isSelected={loc.id === selectedId}
            isSource={loc.id === sourceId}
            isDestination={loc.id === destinationId}
            showLabel={showLabels}
            mode={mode}
            palette={palette}
            onSelect={onSelectLocation}
          />
        ))}
      </Pane>
    </>
  )
}
