export default function RaahiLogo({ size = 28, showWordmark = true, compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" fill="var(--bg-primary)" stroke="var(--border-strong)" strokeWidth="2" />
        <path
          d="M18 48V16H36C42 16 46 20 46 25.5C46 31 42 35 36 35H18"
          stroke="var(--accent-active)"
          strokeWidth="3.5"
          strokeLinecap="square"
        />
        <path
          d="M31 35L45 48"
          stroke="var(--accent-success)"
          strokeWidth="3.5"
          strokeLinecap="square"
        />
        <circle cx="18" cy="16" r="4" fill="var(--text-primary)" stroke="var(--accent-active)" strokeWidth="2" />
        <circle cx="18" cy="48" r="3.5" fill="var(--bg-primary)" stroke="var(--accent-active)" strokeWidth="2" />
        <circle cx="45" cy="48" r="4" fill="var(--accent-success)" />
        <path d="M46 12H54M50 8V16" stroke="var(--accent-warning)" strokeWidth="2.5" strokeLinecap="square" />
      </svg>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display font-bold tracking-wider text-base text-[var(--text-primary)]">
            RAAHI
          </span>
          {!compact && (
            <span className="font-mono-tech text-[10px] tracking-widest uppercase text-[var(--text-secondary)] mt-0.5">
              Every step, the right way.
            </span>
          )}
        </span>
      )}
    </span>
  )
}
