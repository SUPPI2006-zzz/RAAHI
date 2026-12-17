export default function MoirePattern({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none opacity-20 ${className}`}
      style={{
        backgroundImage:
          'repeating-linear-gradient(0deg, var(--border-strong) 0px, var(--border-strong) 1px, transparent 1px, transparent 8px), repeating-linear-gradient(3deg, var(--accent-active) 0px, var(--accent-active) 1px, transparent 1px, transparent 9px)',
      }}
    />
  )
}
