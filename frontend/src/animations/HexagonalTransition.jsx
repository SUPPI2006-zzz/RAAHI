import { useEffect, useState } from 'react'
import { useMotion } from '../hooks/useMotion'
import { MOTION_TIMINGS } from './motionConfig'

export default function HexagonalTransition({ modeKey }) {
  const { shouldAnimateFunctional } = useMotion()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!modeKey || !shouldAnimateFunctional) return undefined
    setVisible(true)
    const timer = window.setTimeout(
      () => setVisible(false),
      MOTION_TIMINGS.hexTransitionMs,
    )
    return () => window.clearTimeout(timer)
  }, [modeKey, shouldAnimateFunctional])

  if (!visible) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[860] grid grid-cols-6 grid-rows-4 gap-1 p-2"
    >
      {Array.from({ length: 24 }).map((_, idx) => (
        <div
          key={idx}
          className="border border-[var(--accent-active)] bg-[var(--bg-primary)]/40"
          style={{
            clipPath:
              'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
          }}
        />
      ))}
    </div>
  )
}
