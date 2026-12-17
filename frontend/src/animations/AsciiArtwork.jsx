import { useMemo } from 'react'

const DENSITY_CHARS = ' .:-=+*#%@'

export default function AsciiArtwork({ rows = 10, cols = 34, className = '' }) {
  const lines = useMemo(() => {
    const out = []
    for (let r = 0; r < rows; r += 1) {
      let rowStr = ''
      for (let c = 0; c < cols; c += 1) {
        const nx = (c / cols) * 2 - 1
        const ny = (r / rows) * 2 - 1
        const dist = Math.hypot(nx, ny * 1.3)
        const wave = Math.sin(nx * 4.5) * Math.cos(ny * 3.5)
        const density = Math.max(0, Math.min(1, 1 - dist * 0.75 + wave * 0.18))
        const ch = DENSITY_CHARS[Math.floor(density * (DENSITY_CHARS.length - 1))]
        rowStr += ch
      }
      out.push(rowStr)
    }
    return out
  }, [rows, cols])

  return (
    <pre
      aria-hidden="true"
      className={`font-mono-tech text-[10px] leading-[1.15] select-none text-[var(--accent-active)] opacity-70 overflow-hidden ${className}`}
    >
      {lines.join('\n')}
    </pre>
  )
}
