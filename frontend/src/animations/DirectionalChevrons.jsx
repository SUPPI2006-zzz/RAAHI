import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { Marker, useMap } from 'react-leaflet'
import { useMotion } from '../hooks/useMotion'

export default function DirectionalChevrons({ positions, color = '#00E5FF' }) {
  const map = useMap()
  const { shouldAnimateFunctional, routeAnimationStyle } = useMotion()
  const [zoom, setZoom] = useState(() => map.getZoom())
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const onZoom = () => setZoom(map.getZoom())
    map.on('zoomend', onZoom)
    return () => map.off('zoomend', onZoom)
  }, [map])

  useEffect(() => {
    if (!shouldAnimateFunctional || routeAnimationStyle !== 'chevrons') {
      return undefined
    }
    const timer = window.setInterval(() => {
      setPhase((p) => (p + 1) % 3)
    }, 350)
    return () => window.clearInterval(timer)
  }, [shouldAnimateFunctional, routeAnimationStyle])

  const chevrons = useMemo(() => {
    if (!positions || positions.length < 2 || routeAnimationStyle !== 'chevrons') {
      return []
    }
    const stepRatio = zoom >= 1.5 ? 0.25 : 0.5
    const items = []
    for (let i = 0; i < positions.length - 1; i += 1) {
      const p1 = positions[i]
      const p2 = positions[i + 1]
      const pt1 = map.latLngToLayerPoint(p1)
      const pt2 = map.latLngToLayerPoint(p2)
      const segLen = Math.hypot(pt2.x - pt1.x, pt2.y - pt1.y)
      if (segLen < 18) continue

      const angleDeg = (Math.atan2(pt2.y - pt1.y, pt2.x - pt1.x) * 180) / Math.PI
      const t = stepRatio + phase * 0.12
      const clampedT = Math.min(0.85, t)
      items.push({
        key: `ch-${i}`,
        pos: [
          p1[0] + (p2[0] - p1[0]) * clampedT,
          p1[1] + (p2[1] - p1[1]) * clampedT,
        ],
        angleDeg,
      })
    }
    return items
  }, [positions, map, zoom, phase, routeAnimationStyle])

  if (chevrons.length === 0) return null

  return chevrons.map((ch) => (
    <Marker
      key={ch.key}
      position={ch.pos}
      interactive={false}
      icon={L.divIcon({
        className: 'raahi-chevron-icon',
        html: `<div style="transform:translate(-50%,-50%) rotate(${ch.angleDeg}deg);color:${color};font-family:var(--font-mono);font-size:13px;font-weight:700;text-shadow:0 0 2px #080d16;">▸</div>`,
        iconSize: [0, 0],
      })}
    />
  ))
}
