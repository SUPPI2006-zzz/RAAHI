import TextDecode from './TextDecode'

export default function CoordinateDecode({
  coordinates,
  label = 'LOCAL_GRID',
  className = '',
}) {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null
  }
  const formatted = `(${Number(coordinates[0]).toFixed(1)}, ${Number(coordinates[1]).toFixed(1)})`
  return (
    <span className={`font-mono-tech ${className}`}>
      <span className="text-[var(--text-muted)] mr-1">{label}:</span>
      <TextDecode text={formatted} durationMs={280} />
    </span>
  )
}
