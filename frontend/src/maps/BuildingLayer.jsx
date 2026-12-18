import { useState } from 'react'
import { Pane, Polygon, useMapEvents } from 'react-leaflet'
import {
  getBuildingFootprint,
  getExtrudedRoof,
  TIER_1_LABELS,
} from './campusArtwork'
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
  const [hoveredId, setHoveredId] = useState(null)
  const [zoom, setZoom] = useState(0.5)

  useMapEvents({
    zoomend(e) {
      setZoom(e.target.getZoom())
    },
  })

  const buildings = (locations || []).filter((l) => l.node_type !== 'intersection')

  return (
    <>
      <Pane name="raahi-buildings" style={{ zIndex: PANE_Z_INDEX.buildings }}>
        {buildings.map((loc) => {
          const isSelected = loc.id === selectedId
          const isHovered = loc.id === hoveredId
          const isSource = loc.id === sourceId
          const isDestination = loc.id === destinationId
          const elevated = isSelected || isHovered

          const footprint = getBuildingFootprint(loc)
          const roof = getExtrudedRoof(
            footprint,
            elevated ? 6 : 3.5,
            elevated ? 7.5 : 4.5,
          )

          const stroke = isSource
            ? palette.mint
            : isDestination
              ? palette.orange
              : isSelected || isHovered
                ? palette.cyan
                : mode === 'blueprint'
                  ? palette.cyan
                  : palette.buildingStroke

          return (
            <div key={loc.id}>
              {/* Base shadow / footprint */}
              <Polygon
                positions={toLatLngList(footprint)}
                pathOptions={{
                  color: mode === 'blueprint' ? palette.cyan : palette.campusPerimeter,
                  weight: 1,
                  fillColor: palette.bg,
                  fillOpacity: mode === 'blueprint' ? 0.35 : 0.85,
                  interactive: false,
                }}
              />
              {/* Extruded architectural rooftop (B. Building Elevation) */}
              <Polygon
                positions={toLatLngList(roof)}
                pathOptions={{
                  color: stroke,
                  weight: elevated || isSource || isDestination ? 2.4 : 1.4,
                  fillColor: mode === 'blueprint' ? palette.bg : palette.buildingFill,
                  fillOpacity: mode === 'blueprint' ? 0.72 : 0.96,
                }}
                eventHandlers={{
                  mouseover: () => setHoveredId(loc.id),
                  mouseout: () => setHoveredId(null),
                  click: () => {
                    if (onSelectLocation) onSelectLocation(loc)
                  },
                }}
              />
            </div>
          )
        })}
      </Pane>

      <Pane name="raahi-markers" style={{ zIndex: PANE_Z_INDEX.markers }}>
        {buildings.map((loc) => {
          const isKey =
            loc.id === selectedId ||
            loc.id === hoveredId ||
            loc.id === sourceId ||
            loc.id === destinationId
          const zoomShow =
            showLabels && (isKey || zoom >= 0.75 || TIER_1_LABELS.has(loc.id))

          return (
            <LocationMarker
              key={`m-${loc.id}`}
              location={loc}
              isSelected={loc.id === selectedId}
              isSource={loc.id === sourceId}
              isDestination={loc.id === destinationId}
              showLabel={zoomShow}
              mode={mode}
              palette={palette}
              onSelect={onSelectLocation}
            />
          )
        })}
      </Pane>
    </>
  )
}
