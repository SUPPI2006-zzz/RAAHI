import { useMemo } from 'react'
import L from 'leaflet'
import { Marker, Tooltip } from 'react-leaflet'
import { toLatLng } from './coordinateTransform'

export default function LocationMarker({
  location,
  isSelected = false,
  isSource = false,
  isDestination = false,
  showLabel = true,
  mode = 'campus',
  palette,
  onSelect,
}) {
  const icon = useMemo(() => {
    let bg = palette.buildingFill
    let border = palette.buildingStroke
    let text = palette.textPrimary
    let badge = ''

    if (isSource) {
      bg = palette.mint
      border = palette.textPrimary
      text = '#041c13'
      badge = 'S'
    } else if (isDestination) {
      bg = palette.orange
      border = palette.textPrimary
      text = '#ffffff'
      badge = 'D'
    } else if (isSelected) {
      bg = palette.cyan
      border = palette.textPrimary
      text = '#04131c'
      badge = '•'
    }

    const labelText =
      mode === 'blueprint'
        ? location.building_id || location.id
        : location.name

    const html = `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:auto;">
        <div style="width:${badge ? 18 : 11}px;height:${badge ? 18 : 11}px;background:${bg};border:2px solid ${border};color:${text};font-family:var(--font-mono);font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;">
          ${badge}
        </div>
        ${
          showLabel
            ? `<span style="margin-top:2px;padding:1px 4px;background:${palette.buildingFill};border:1px solid ${palette.campusPerimeter};color:${palette.textPrimary};font-family:var(--font-mono);font-size:9px;white-space:nowrap;">${labelText}</span>`
            : ''
        }
      </div>
    `
    return L.divIcon({
      className: 'raahi-div-icon',
      html,
      iconSize: [0, 0],
    })
  }, [location, isSelected, isSource, isDestination, showLabel, mode, palette])

  return (
    <Marker
      position={toLatLng(location.coordinates)}
      icon={icon}
      eventHandlers={{
        click: () => {
          if (onSelect) onSelect(location)
        },
      }}
    >
      <Tooltip direction="top" offset={[0, -8]}>
        <div className="font-mono-tech text-[11px]">
          <strong>{location.name}</strong> ({location.category})
        </div>
      </Tooltip>
    </Marker>
  )
}
