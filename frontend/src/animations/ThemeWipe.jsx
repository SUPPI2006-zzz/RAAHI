import { useEffect, useRef, useState } from 'react'
import { motion as Motion } from 'motion/react'
import { useMotion } from '../hooks/useMotion'
import { useTheme } from '../hooks/useTheme'
import { DIRECT_EASE, MOTION_TIMINGS } from './motionConfig'

export default function ThemeWipe() {
  const { resolvedTheme } = useTheme()
  const { shouldAnimateFunctional } = useMotion()
  const prevThemeRef = useRef(resolvedTheme)
  const [wiping, setWiping] = useState(false)

  useEffect(() => {
    if (prevThemeRef.current === resolvedTheme) return undefined
    prevThemeRef.current = resolvedTheme
    if (!shouldAnimateFunctional) return undefined

    setWiping(true)
    const timer = window.setTimeout(() => setWiping(false), MOTION_TIMINGS.themeWipeMs)
    return () => window.clearTimeout(timer)
  }, [resolvedTheme, shouldAnimateFunctional])

  if (!wiping) return null

  return (
    <Motion.div
      aria-hidden="true"
      initial={{ clipPath: 'inset(0% 100% 0% 0%)' }}
      animate={{ clipPath: 'inset(0% 0% 0% 100%)' }}
      transition={{ duration: MOTION_TIMINGS.themeWipeMs / 1000, ease: DIRECT_EASE }}
      className="pointer-events-none fixed inset-0 z-[var(--z-shutter)] bg-[var(--accent-active)]/15 border-r-2 border-[var(--accent-active)]"
    />
  )
}
