import { useEffect, useState } from 'react'
import { useMotion } from '../hooks/useMotion'

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-.'

export default function TextDecode({ text = '', className = '', durationMs = 320 }) {
  const { shouldAnimateFunctional } = useMotion()
  const [display, setDisplay] = useState(text)

  useEffect(() => {
    if (!text || !shouldAnimateFunctional) {
      setDisplay(text)
      return undefined
    }

    const clamped = Math.min(650, Math.max(250, durationMs))
    const totalSteps = 8
    const intervalMs = Math.max(16, Math.floor(clamped / totalSteps))
    let step = 0

    const timer = window.setInterval(() => {
      step += 1
      if (step >= totalSteps) {
        setDisplay(text)
        window.clearInterval(timer)
        return
      }
      const revealCount = Math.floor((step / totalSteps) * text.length)
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ' || idx < revealCount) return ch
          return GLYPHS[(idx + step * 3) % GLYPHS.length]
        })
        .join('')
      setDisplay(next)
    }, intervalMs)

    return () => window.clearInterval(timer)
  }, [text, durationMs, shouldAnimateFunctional])

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{display}</span>
    </span>
  )
}
