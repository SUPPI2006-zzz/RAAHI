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
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        aria-label={label}
        className="grid gap-1 bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]"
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
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-center cursor-pointer transition-colors duration-150 ${
                active
                  ? 'bg-[var(--accent-active)] text-[#04101d] shadow-[var(--shadow-sm)]'
                  : 'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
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
