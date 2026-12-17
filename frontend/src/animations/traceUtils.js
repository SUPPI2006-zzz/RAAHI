/**
 * Deterministic trace state reconstruction for BFS, DFS, and Dijkstra visualization.
 */

export function describeTraceEvent(ev) {
  if (!ev) return 'Ready to run algorithm.'
  switch (ev.event_type) {
    case 'algorithm_started':
      return `Initialized algorithm at ${ev.current_node}.`
    case 'node_discovered':
      return `Discovered ${ev.neighbor_node || ev.current_node}${ev.edge_id ? ` via ${ev.edge_id}` : ''}.`
    case 'node_enqueued':
      return `Enqueued ${ev.current_node} into FIFO Queue.`
    case 'node_pushed':
      return `Pushed ${ev.current_node} onto LIFO Stack.`
    case 'node_extracted':
      return `Extracted min-distance node ${ev.current_node} (${ev.updated_distance ?? 0} m) from Priority Queue.`
    case 'node_visited':
      return `Visited / finalized ${ev.current_node}.`
    case 'edge_examined':
      return `Examined edge ${ev.edge_id}: ${ev.current_node} → ${ev.neighbor_node}.`
    case 'blocked_edge_ignored':
      return `Ignored blocked edge ${ev.edge_id} (${ev.current_node} → ${ev.neighbor_node}).`
    case 'inaccessible_edge_ignored':
      return `Ignored inaccessible edge ${ev.edge_id}.`
    case 'distance_updated':
      return `Relaxed ${ev.neighbor_node}: distance updated to ${ev.updated_distance} m.`
    case 'predecessor_updated':
      return `Updated predecessor of ${ev.neighbor_node} to ${ev.current_node}.`
    case 'destination_reached':
      return `Destination ${ev.current_node} reached.`
    case 'path_reconstructed':
      return `Reconstructed final path to ${ev.current_node} using Stack.`
    case 'algorithm_completed':
      return 'Algorithm execution completed.'
    default:
      return `${ev.event_type} at ${ev.current_node || 'graph'}.`
  }
}

export function reconstructTraceState(trace = [], stepIndex = 0, result = null) {
  if (!Array.isArray(trace) || trace.length === 0) {
    return {
      currentNode: null,
      neighborNode: null,
      activeEdge: null,
      discoveredNodes: [],
      visitedNodes: [],
      blockedEdges: [],
      distances: {},
      predecessors: {},
      structureState: null,
      operationText: result ? 'No trace events recorded.' : 'Run an algorithm to inspect trace.',
      showFinalPath: Boolean(result?.success),
      isTruncated: Boolean(result?.metadata?.trace_truncated),
    }
  }

  const bounded = Math.max(0, Math.min(trace.length - 1, stepIndex))
  const discovered = new Set()
  const visited = []
  const visitedSet = new Set()
  const blocked = new Set()
  const distances = {}
  const predecessors = {}

  for (let i = 0; i <= bounded; i += 1) {
    const ev = trace[i]
    if (!ev) continue

    if (
      (ev.event_type === 'node_discovered' ||
        ev.event_type === 'node_enqueued' ||
        ev.event_type === 'node_pushed') &&
      (ev.neighbor_node || ev.current_node)
    ) {
      discovered.add(ev.neighbor_node || ev.current_node)
    }

    if (ev.event_type === 'node_visited' && ev.current_node && !visitedSet.has(ev.current_node)) {
      visitedSet.add(ev.current_node)
      visited.push(ev.current_node)
    }

    if (
      (ev.event_type === 'blocked_edge_ignored' ||
        ev.event_type === 'inaccessible_edge_ignored') &&
      ev.edge_id
    ) {
      blocked.add(ev.edge_id)
    }

    if (ev.event_type === 'algorithm_started' && ev.current_node && ev.updated_distance !== null) {
      distances[ev.current_node] = ev.updated_distance
    }

    if (ev.event_type === 'distance_updated' && ev.neighbor_node && ev.updated_distance !== null) {
      distances[ev.neighbor_node] = ev.updated_distance
    }

    if (ev.event_type === 'predecessor_updated' && ev.neighbor_node && ev.current_node) {
      predecessors[ev.neighbor_node] = ev.current_node
    }
  }

  const currentEvent = trace[bounded]
  return {
    currentNode: currentEvent?.current_node || null,
    neighborNode: currentEvent?.neighbor_node || null,
    activeEdge: currentEvent?.edge_id || null,
    discoveredNodes: Array.from(discovered),
    visitedNodes: visited,
    blockedEdges: Array.from(blocked),
    distances,
    predecessors,
    structureState: currentEvent?.structure_state || null,
    operationText: describeTraceEvent(currentEvent),
    showFinalPath: Boolean(result?.success) && bounded >= trace.length - 1,
    isTruncated: Boolean(result?.metadata?.trace_truncated),
  }
}
