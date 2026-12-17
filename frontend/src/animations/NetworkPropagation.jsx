export default function NetworkPropagation({ traceState, algorithm }) {
  const {
    operationText,
    currentNode,
    discoveredNodes,
    visitedNodes,
    distances,
    structureState,
    isTruncated,
  } = traceState

  const structureLabel =
    algorithm === 'bfs'
      ? `FIFO Queue Size: ${structureState?.queue_size ?? '-'}`
      : algorithm === 'dfs'
        ? `LIFO Stack Size: ${structureState?.stack_size ?? '-'}`
        : `Priority Queue Size: ${structureState?.heap_size ?? '-'}`

  const distanceEntries = Object.entries(distances).slice(0, 6)

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3 font-mono-tech text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
        <span className="text-[var(--accent-active)] font-semibold">{operationText}</span>
        <span className="text-[var(--text-secondary)]">{structureLabel}</span>
      </div>

      {isTruncated && (
        <div className="text-[11px] text-[var(--accent-warning)]">
          Trace was truncated at backend max_trace_events limit.
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <div className="text-[10px] text-[var(--text-muted)]">CURRENT NODE</div>
          <div>{currentNode || '-'}</div>
        </div>
        <div>
          <div className="text-[10px] text-[var(--text-muted)]">DISCOVERED</div>
          <div>{discoveredNodes.length}</div>
        </div>
        <div>
          <div className="text-[10px] text-[var(--text-muted)]">VISITED</div>
          <div className="text-[var(--accent-success)]">{visitedNodes.length}</div>
        </div>
        <div>
          <div className="text-[10px] text-[var(--text-muted)]">ALGORITHM</div>
          <div className="uppercase">{algorithm}</div>
        </div>
      </div>

      {algorithm === 'dijkstra' && distanceEntries.length > 0 && (
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <div className="text-[10px] text-[var(--text-muted)] mb-1">TENTATIVE DISTANCES</div>
          <div className="flex flex-wrap gap-2">
            {distanceEntries.map(([nid, dist]) => (
              <span key={nid} className="px-2 py-0.5 bg-[var(--bg-muted)] border border-[var(--border-subtle)]">
                {nid}: {dist}m
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
