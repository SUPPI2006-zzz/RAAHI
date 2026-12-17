import { useMemo } from 'react'

export default function CampusBlueprintSvg({
  graphData,
  selectedId = null,
  sourceId = null,
  destinationId = null,
  activeEdgeIds = [],
  blockedEdgeIds = [],
  visitedNodeIds = [],
  currentNodeId = null,
  onSelectNode = null,
  compact = false,
  className = '',
}) {
  const activeSet = useMemo(() => new Set(activeEdgeIds), [activeEdgeIds])
  const blockedSet = useMemo(() => new Set(blockedEdgeIds), [blockedEdgeIds])
  const visitedSet = useMemo(() => new Set(visitedNodeIds), [visitedNodeIds])

  const nodes = graphData?.nodes || []
  const edges = graphData?.edges || []

  if (!nodes.length) {
    return (
      <div className={`flex items-center justify-center bg-blueprint-grid border border-[var(--border-subtle)] p-6 text-xs font-mono-tech text-[var(--text-secondary)] ${className}`}>
        LOADING DEMONSTRATION CAMPUS TOPOLOGY...
      </div>
    )
  }

  return (
    <div className={`relative bg-blueprint-grid border border-[var(--border-subtle)] overflow-hidden ${className}`}>
      <div className="absolute top-2 left-2 z-10 px-2 py-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
        Demonstration Campus // Local Grid (m)
      </div>

      <svg
        viewBox="0 0 600 450"
        className="w-full h-full block select-none"
        role="img"
        aria-label="Demonstration campus graph topology"
      >
        {/* Edges */}
        {edges.map((edge) => {
          const pts =
            edge.waypoints && edge.waypoints.length >= 2
              ? edge.waypoints.map(([x, y]) => `${x},${450 - y}`).join(' ')
              : null
          if (!pts) return null

          const isBlocked = edge.blocked || blockedSet.has(edge.id)
          const isActive = activeSet.has(edge.id)
          const isStairs = edge.pathway_type === 'stairs' || edge.accessible === false

          let stroke = 'var(--border-strong)'
          let strokeWidth = 1.6
          let dashArray = isStairs ? '4 3' : undefined

          if (isBlocked) {
            stroke = 'var(--accent-warning)'
            strokeWidth = 2.5
            dashArray = '5 4'
          } else if (isActive) {
            stroke = 'var(--accent-active)'
            strokeWidth = 3.5
            dashArray = undefined
          }

          return (
            <polyline
              key={edge.id}
              points={pts}
              fill="none"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={dashArray}
              opacity={isBlocked || isActive ? 1 : 0.7}
            />
          )
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const [x, rawY] = node.coordinates
          const y = 450 - rawY
          const isIntersection = node.node_type === 'intersection'
          const isSource = node.id === sourceId
          const isDest = node.id === destinationId
          const isSelected = node.id === selectedId
          const isCurrent = node.id === currentNodeId
          const isVisited = visitedSet.has(node.id)

          let fill = 'var(--bg-surface)'
          let stroke = 'var(--text-secondary)'
          let radius = isIntersection ? 3.5 : 6

          if (isVisited) {
            fill = 'var(--bg-elevated)'
            stroke = 'var(--accent-active)'
          }
          if (isSource) {
            fill = 'var(--accent-success)'
            stroke = 'var(--text-primary)'
            radius = 8
          } else if (isDest) {
            fill = 'var(--accent-warning)'
            stroke = 'var(--text-primary)'
            radius = 8
          } else if (isCurrent) {
            fill = 'var(--accent-active)'
            stroke = 'var(--text-primary)'
            radius = 8.5
          } else if (isSelected) {
            fill = 'var(--accent-active)'
            stroke = 'var(--text-primary)'
            radius = 7.5
          }

          return (
            <g
              key={node.id}
              className={onSelectNode && !isIntersection ? 'cursor-pointer' : undefined}
              onClick={() => {
                if (onSelectNode && !isIntersection) onSelectNode(node)
              }}
            >
              <circle
                cx={x}
                cy={y}
                r={radius}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected || isSource || isDest || isCurrent ? 2 : 1.5}
              />
              {!compact && !isIntersection && (
                <text
                  x={x}
                  y={y - 10}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                >
                  {node.name.length > 16 ? `${node.name.slice(0, 14)}..` : node.name}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
