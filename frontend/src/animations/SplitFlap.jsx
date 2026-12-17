import { useEffect, useState } from 'react'
import { useTheme } from '../hooks/useTheme'

export default function SplitFlap({ value = '', length = 0, className = '' }) {
  const { preferences } = useTheme()
  const padded = length > 0 ? value.padEnd(length, ' ').slice(0, length) : value
  const [shown, setShown] = useState(padded)

  useEffect(() => {
    if (preferences.reducedMotion) {
      setShown(padded)
      return undefined
    }

    let frame = 0
    const maxFrames = 4
    const timer = window.setInterval(() => {
      frame += 1
      if (frame >= maxFrames) {
        setShown(padded)
        window.clearInterval(timer)
        return
      }
      setShown(
        padded
          .split('')
          .map((ch, idx) => (idx <= frame * 3 || ch === ' ' ? ch : '-'))
          .join(''),
      )
    }, 40)

    return () => window.clearInterval(timer)
  }, [padded, preferences.reducedMotion])

  return (
    <span
      className={`inline-flex gap-0.5 font-mono-tech uppercase ${className}`}
      aria-label={value}
    >
      {shown.split('').map((ch, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="inline-flex items-center justify-center min-w-[1.25ch] px-1 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
        >
          {ch}
        </span>
      ))}
    </span>
  )
}
