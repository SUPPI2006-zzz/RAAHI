import { useEffect, useState } from 'react'
import { useMotion } from '../hooks/useMotion'

const BANDS = [
  { id: 0, width: '78%', tone: 'var(--accent-active)' },
  { id: 1, width: '54%', tone: 'var(--accent-success)' },
  { id: 2, width: '92%', tone: 'var(--border-strong)' },
  { id: 3, width: '40%', tone: 'var(--accent-warning)' },
  { id: 4, width: '66%', tone: 'var(--text-muted)' },
]

export default function PixelSorting({ triggerKey = 0, className = '' }) {
  const { shouldAnimateDecorative } = useMotion()
  const [sorted, setSorted] = useState(true)

  useEffect(() => {
    if (!shouldAnimateDecorative) {
      setSorted(true)
      return undefined
    }
    setSorted(false)
    const timer = window.setTimeout(() => setSorted(true), 240)
    return () => window.clearTimeout(timer)
  }, [triggerKey, shouldAnimateDecorative])

  const ordered = sorted
    ? [...BANDS].sort((a, b) => parseInt(a.width, 10) - parseInt(b.width, 10))
    : BANDS

  return (
    <div aria-hidden="true" className={`flex flex-col gap-1 ${className}`}>
      {ordered.map((band) => (
        <div
          key={band.id}
          className="h-1 transition-all duration-200"
          style={{ width: band.width, backgroundColor: band.tone, opacity: 0.7 }}
        />
      ))}
    </div>
  )
}
