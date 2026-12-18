import { motion as Motion } from 'motion/react'
import { DIRECT_EASE } from './motionConfig'

export function PlayPauseMorphIcon({ playing, className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      {playing ? (
        <Motion.g
          key="pause"
          initial={{ opacity: 0.4, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.14, ease: DIRECT_EASE }}
        >
          <rect x="6" y="5" width="4" height="14" />
          <rect x="14" y="5" width="4" height="14" />
        </Motion.g>
      ) : (
        <Motion.polygon
          key="play"
          points="7,5 19,12 7,19"
          initial={{ opacity: 0.4, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.14, ease: DIRECT_EASE }}
        />
      )}
    </svg>
  )
}
