import { useEffect, useState } from 'react'
import { useMapEvents } from 'react-leaflet'
import { toXY } from '../maps/coordinateTransform'

export default function MapCrosshair() {
  const [coords, setCoords] = useState(null)
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setIsTouch(window.matchMedia('(pointer: coarse)').matches)
    }
  }, [])

  useMapEvents({
    mousemove(e) {
      if (isTouch) return
      const [x, y] = toXY([e.latlng.lat, e.latlng.lng])
      setCoords([Math.round(x), Math.round(y)])
    },
    mouseout() {
      setCoords(null)
    },
  })

  if (isTouch || !coords) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2.5 right-2.5 z-[900] px-2.5 py-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono-tech text-[10px] text-[var(--text-secondary)]"
    >
      GRID ({coords[0]}m, {coords[1]}m)
    </div>
  )
}
