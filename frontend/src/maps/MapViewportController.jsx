import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { getPolylineBounds, toLatLng } from './coordinateTransform'
import { CAMPUS_BOUNDS, DEFAULT_CENTER, DEFAULT_ZOOM } from './mapBounds'

export default function MapViewportController({
  routeCoords = null,
  selectedLocation = null,
  isFullscreen = false,
  fitCampusSignal = 0,
  fitRouteSignal = 0,
  resetSignal = 0,
  zoomDeltaSignal = null,
}) {
  const map = useMap()
  const lastRouteKeyRef = useRef('')
  const lastSelectedIdRef = useRef('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize()
    }, 80)
    const container = map.getContainer?.()
    let observer = null
    if (container && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false })
      })
      observer.observe(container)
    }
    return () => {
      window.clearTimeout(timer)
      observer?.disconnect()
    }
  }, [map, isFullscreen])

  useEffect(() => {
    if (fitCampusSignal > 0) {
      map.fitBounds(CAMPUS_BOUNDS, { padding: [24, 24] })
    }
  }, [map, fitCampusSignal])

  useEffect(() => {
    if (resetSignal > 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM)
    }
  }, [map, resetSignal])

  useEffect(() => {
    if (!zoomDeltaSignal) return
    if (zoomDeltaSignal.delta > 0) map.zoomIn()
    else if (zoomDeltaSignal.delta < 0) map.zoomOut()
  }, [map, zoomDeltaSignal])

  useEffect(() => {
    if (!routeCoords || routeCoords.length < 2) {
      lastRouteKeyRef.current = ''
      return
    }
    const key = `${routeCoords[0]}->${routeCoords[routeCoords.length - 1]}:${routeCoords.length}:${fitRouteSignal}`
    if (key !== lastRouteKeyRef.current) {
      lastRouteKeyRef.current = key
      const bounds = getPolylineBounds(routeCoords)
      if (bounds) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 2 })
      }
    }
  }, [map, routeCoords, fitRouteSignal])

  useEffect(() => {
    if (!selectedLocation?.id) return
    if (selectedLocation.id !== lastSelectedIdRef.current) {
      lastSelectedIdRef.current = selectedLocation.id
      map.panTo(toLatLng(selectedLocation.coordinates))
    }
  }, [map, selectedLocation])

  return null
}
