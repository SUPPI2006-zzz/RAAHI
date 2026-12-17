export default function MechanicalSelector({
  label,
  options,
  value,
  onChange,
  className = '',
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        aria-label={label}
        className="grid gap-1 bg-[var(--bg-muted)] p-1 border border-[var(--border-subtle)]"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = opt.value === value
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.value)}
              className={`px-2.5 py-1.5 text-xs font-mono-tech uppercase tracking-wide border text-center cursor-pointer transition-colors duration-100 ${
                active
                  ? 'bg-[var(--accent-active)] text-[var(--accent-active-ink)] border-[var(--accent-active)] font-semibold'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
