/**
 * Centralized coordinate transformation for RAAHI's L.CRS.Simple local metric grid.
 *
 * Dataset coordinates are [x, y] in local meters (x: East-West, y: South-North).
 * Leaflet CRS.Simple expects [lat, lng] = [y, x].
 */

export function toLatLng(coords) {
  if (!Array.isArray(coords) || coords.length < 2) {
    return [0, 0]
  }
  const x = Number(coords[0])
  const y = Number(coords[1])
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return [0, 0]
  }
  return [y, x]
}

export function toLatLngList(coordList) {
  if (!Array.isArray(coordList)) return []
  return coordList.map(toLatLng)
}

export function toXY(latLng) {
  if (!Array.isArray(latLng) || latLng.length < 2) {
    return [0, 0]
  }
  return [Number(latLng[1]), Number(latLng[0])]
}

export function getPolylineBounds(latLngs) {
  if (!Array.isArray(latLngs) || latLngs.length === 0) {
    return null
  }
  let minLat = Infinity
  let minLng = Infinity
  let maxLat = -Infinity
  let maxLng = -Infinity

  for (const [lat, lng] of latLngs) {
    if (lat < minLat) minLat = lat
    if (lng < minLng) minLng = lng
    if (lat > maxLat) maxLat = lat
    if (lng > maxLng) maxLng = lng
  }
  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ]
}
