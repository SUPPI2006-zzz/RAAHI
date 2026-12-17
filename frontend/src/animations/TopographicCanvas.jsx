import { useEffect, useRef } from 'react'
import { useTheme } from '../hooks/useTheme'
import { useMotion } from '../hooks/useMotion'

function scalarField(x, y, t) {
  return (
    Math.sin(x * 0.011 + t) * Math.cos(y * 0.013 - t * 0.7) +
    0.55 * Math.sin((x + y) * 0.008 - t * 0.5)
  )
}

export default function TopographicCanvas({ className = '' }) {
  const canvasRef = useRef(null)
  const { resolvedTheme } = useTheme()
  const { shouldAnimateDecorative } = useMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let rafId = null
    let phase = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (width < 10 || height < 10) return

      ctx.clearRect(0, 0, width, height)
      ctx.strokeStyle =
        resolvedTheme === 'light'
          ? 'rgba(0, 119, 153, 0.16)'
          : 'rgba(0, 229, 255, 0.14)'
      ctx.lineWidth = 1

      // Adaptive cell size for desktop vs mobile performance
      const cell = width < 640 ? 22 : 16
      const cols = Math.ceil(width / cell)
      const rows = Math.ceil(height / cell)
      const levels = [-0.6, -0.2, 0.2, 0.6]

      for (const lvl of levels) {
        ctx.beginPath()
        for (let r = 0; r < rows; r += 1) {
          const y = r * cell
          for (let c = 0; c < cols; c += 1) {
            const x = c * cell
            const v0 = scalarField(x, y, phase)
            const v1 = scalarField(x + cell, y, phase)
            const v2 = scalarField(x + cell, y + cell, phase)
            const v3 = scalarField(x, y + cell, phase)

            const pts = []
            if ((v0 < lvl) !== (v1 < lvl)) {
              const t = (lvl - v0) / (v1 - v0 || 1e-5)
              pts.push([x + t * cell, y])
            }
            if ((v1 < lvl) !== (v2 < lvl)) {
              const t = (lvl - v1) / (v2 - v1 || 1e-5)
              pts.push([x + cell, y + t * cell])
            }
            if ((v2 < lvl) !== (v3 < lvl)) {
              const t = (lvl - v2) / (v3 - v2 || 1e-5)
              pts.push([x + (1 - t) * cell, y + cell])
            }
            if ((v3 < lvl) !== (v0 < lvl)) {
              const t = (lvl - v3) / (v0 - v3 || 1e-5)
              pts.push([x, y + (1 - t) * cell])
            }
            if (pts.length >= 2) {
              ctx.moveTo(pts[0][0], pts[0][1])
              ctx.lineTo(pts[1][0], pts[1][1])
            }
          }
        }
        ctx.stroke()
      }
    }

    const tick = () => {
      if (shouldAnimateDecorative) {
        phase += 0.008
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
    />
  )
}
