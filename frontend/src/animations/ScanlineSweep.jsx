import { useEffect, useState } from 'react'
import { motion as Motion } from 'motion/react'
import { useMotion } from '../hooks/useMotion'
import { DIRECT_EASE, MOTION_TIMINGS } from './motionConfig'

export default function ScanlineSweep({ triggerKey }) {
  const { shouldAnimateFunctional } = useMotion()
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (!triggerKey || !shouldAnimateFunctional) return undefined
    setActive(true)
    const timer = window.setTimeout(
      () => setActive(false),
      MOTION_TIMINGS.scanlineDurationMs,
    )
    return () => window.clearTimeout(timer)
  }, [triggerKey, shouldAnimateFunctional])

  if (!active) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[850] overflow-hidden"
    >
      <Motion.div
        key={triggerKey}
        initial={{ top: '0%', opacity: 0.9 }}
        animate={{ top: '100%', opacity: 0.2 }}
        transition={{
          duration: MOTION_TIMINGS.scanlineDurationMs / 1000,
          ease: DIRECT_EASE,
        }}
        className="absolute inset-x-0 h-[2px] bg-[var(--accent-active)]"
      />
    </div>
  )
}
