import { useEffect, useRef } from 'react'
import { Polyline } from 'react-leaflet'
import { useMotion } from '../hooks/useMotion'

export default function MarchingRoute({ positions, color = '#ffffff' }) {
  const polyRef = useRef(null)
  const { shouldAnimateFunctional, routeAnimationStyle } = useMotion()

  useEffect(() => {
    const layer = polyRef.current
    if (!layer || !shouldAnimateFunctional || routeAnimationStyle !== 'marching') {
      return undefined
    }

    let rafId = null
    let offset = 0

    const step = () => {
      offset = (offset - 0.6) % 24
      const el = layer.getElement?.()
      if (el) {
        el.style.strokeDashoffset = String(offset)
      }
      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [positions, shouldAnimateFunctional, routeAnimationStyle])

  if (!positions || positions.length < 2 || routeAnimationStyle !== 'marching') {
    return null
  }

  return (
    <Polyline
      ref={polyRef}
      positions={positions}
      pathOptions={{
        color,
        weight: 2.2,
        dashArray: '8 16',
        opacity: 0.9,
        interactive: false,
      }}
    />
  )
}
