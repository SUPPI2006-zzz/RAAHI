import { useEffect, useRef } from 'react'
import { useTheme } from '../hooks/useTheme'
import { useMotion } from '../hooks/useMotion'

const SEEDS = [
  { x: 0.18, y: 0.25, vx: 0.0007, vy: 0.0005 },
  { x: 0.45, y: 0.18, vx: -0.0005, vy: 0.0006 },
  { x: 0.78, y: 0.28, vx: 0.0004, vy: -0.0006 },
  { x: 0.28, y: 0.62, vx: 0.0006, vy: 0.0004 },
  { x: 0.62, y: 0.58, vx: -0.0006, vy: -0.0004 },
  { x: 0.84, y: 0.76, vx: -0.0004, vy: 0.0005 },
  { x: 0.15, y: 0.82, vx: 0.0005, vy: -0.0005 },
]

export default function VoronoiCanvas({ className = '' }) {
  const canvasRef = useRef(null)
  const { resolvedTheme } = useTheme()
  const { shouldAnimateDecorative } = useMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let rafId = null
    let t = 0

    const resize = () => {
      const w = Math.max(1, Math.floor(canvas.clientWidth / 4))
      const h = Math.max(1, Math.floor(canvas.clientHeight / 4))
      canvas.width = w
      canvas.height = h
    }

    const draw = () => {
      const w = canvas.width
      const h = canvas.height
      if (w < 2 || h < 2) return

      const pts = SEEDS.map((s, idx) => ({
        x: (s.x + Math.sin(t + idx) * 0.05) * w,
        y: (s.y + Math.cos(t * 0.8 + idx * 1.4) * 0.05) * h,
      }))

      const img = ctx.createImageData(w, h)
      const data = img.data
      const isLight = resolvedTheme === 'light'

      for (let py = 0; py < h; py += 1) {
        for (let px = 0; px < w; px += 1) {
          let d1 = Infinity
          let d2 = Infinity
          for (let k = 0; k < pts.length; k += 1) {
            const dx = px - pts[k].x
            const dy = py - pts[k].y
            const dist = dx * dx + dy * dy
            if (dist < d1) {
              d2 = d1
              d1 = dist
            } else if (dist < d2) {
              d2 = dist
            }
          }
          const edgeDelta = Math.sqrt(d2) - Math.sqrt(d1)
          const idx = (py * w + px) * 4
          if (edgeDelta < 1.35) {
            data[idx] = isLight ? 0 : 0
            data[idx + 1] = isLight ? 119 : 229
            data[idx + 2] = isLight ? 153 : 255
            data[idx + 3] = isLight ? 45 : 55
          } else {
            data[idx + 3] = 0
          }
        }
      }
      ctx.putImageData(img, 0, 0)
    }

    const tick = () => {
      if (shouldAnimateDecorative) {
        t += 0.015
        draw()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    resize()
    draw()
    window.addEventListener('resize', resize)
    if (shouldAnimateDecorative) {
      rafId = window.requestAnimationFrame(tick)
    }

    return () => {
      window.removeEventListener('resize', resize)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [resolvedTheme, shouldAnimateDecorative])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block w-full h-full ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  )
}
