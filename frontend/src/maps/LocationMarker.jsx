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
    const hasRadar = isSelected || isSource || isDestination

    if (isSource) {
      bg = palette.mint
      border = palette.textPrimary
      text = '#031d12'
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
      badge = '●'
    }

    const labelText =
      mode === 'blueprint'
        ? location.building_id || location.id
        : location.name

    const radarHtml = hasRadar
      ? `<div class="raahi-radar-ring" style="position:absolute;top:50%;left:50%;width:24px;height:24px;border:1.5px solid ${isSource ? palette.mint : isDestination ? palette.orange : palette.cyan};border-radius:9999px;pointer-events:none;"></div>`
      : ''

    const html = `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:auto;">
        <div style="position:relative;">
          ${radarHtml}
          <div style="position:relative;width:${badge ? 20 : 10}px;height:${badge ? 20 : 10}px;background:${bg};border:2px solid ${border};color:${text};font-family:var(--font-mono);font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;">
            ${badge}
          </div>
        </div>
        ${
          showLabel
            ? `<span style="margin-top:3px;padding:1px 5px;background:${palette.buildingFill};border:1px solid ${isSelected ? palette.cyan : palette.campusPerimeter};color:${palette.textPrimary};font-family:var(--font-sans);font-size:10px;font-weight:500;white-space:nowrap;">${labelText}</span>`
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
      <Tooltip direction="top" offset={[0, -10]}>
        <div className="text-[11px]">
          <strong>{location.name}</strong>{' '}
          <span className="font-mono-tech text-[10px] opacity-75">({location.category})</span>
        </div>
      </Tooltip>
    </Marker>
  )
}
