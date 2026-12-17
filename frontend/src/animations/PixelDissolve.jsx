import { useEffect, useState } from 'react'
import { useMotion } from '../hooks/useMotion'

export default function PixelDissolve({ active = true, cols = 8, rows = 4, children, className = '' }) {
  const { shouldAnimateFunctional } = useMotion()
  const [step, setStep] = useState(active ? cols + rows : 0)

  useEffect(() => {
    if (!shouldAnimateFunctional) {
      setStep(active ? cols + rows : 0)
      return undefined
    }
    let current = 0
    const total = cols + rows
    setStep(0)
    const timer = window.setInterval(() => {
      current += 1
      setStep(current)
      if (current >= total) window.clearInterval(timer)
    }, 28)
    return () => window.clearInterval(timer)
  }, [active, cols, rows, shouldAnimateFunctional])

  const cells = []
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const visible = active ? r + c >= step : r + c < step
      cells.push(
        <div
          key={`${r}-${c}`}
          className={visible ? 'bg-[var(--bg-primary)] opacity-85' : 'opacity-0'}
        />,
      )
    }
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {children}
      {step < cols + rows && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {cells}
        </div>
      )}
    </div>
  )
}
