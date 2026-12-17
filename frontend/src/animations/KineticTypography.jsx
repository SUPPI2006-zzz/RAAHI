import { useState } from 'react'
import { useMotion } from '../hooks/useMotion'

export default function KineticTypography({ children, className = '' }) {
  const { reducedMotion } = useMotion()
  const [engaged, setEngaged] = useState(false)

  return (
    <span
      onMouseEnter={() => !reducedMotion && setEngaged(true)}
      onMouseLeave={() => setEngaged(false)}
      className={`inline-block transition-[letter-spacing] duration-150 ${className}`}
      style={{
        letterSpacing: engaged && !reducedMotion ? '0.035em' : 'normal',
      }}
    >
      {children}
    </span>
  )
}
