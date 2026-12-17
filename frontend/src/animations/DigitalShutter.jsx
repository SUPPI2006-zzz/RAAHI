import { motion as Motion } from 'motion/react'
import { useMotion } from '../hooks/useMotion'
import { DIRECT_EASE, MOTION_TIMINGS } from './motionConfig'

export default function DigitalShutter({ children, routeKey }) {
  const { shouldAnimateFunctional } = useMotion()

  if (!shouldAnimateFunctional) {
    return <div className="w-full h-full">{children}</div>
  }

  return (
    <div className="relative w-full h-full">
      <Motion.div
        key={routeKey}
        initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        transition={{ duration: MOTION_TIMINGS.shutterDuration, ease: DIRECT_EASE }}
        className="w-full h-full"
      >
        {children}
      </Motion.div>
    </div>
  )
}
