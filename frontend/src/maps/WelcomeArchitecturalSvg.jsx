import { useMemo } from 'react'
import { getBuildingFootprint, getExtrudedRoof, CAMPUS_PERIMETER } from '../maps/campusArtwork'

export default function WelcomeArchitecturalSvg({ graphData, stage = 7, className = '' }) {
  const nodes = useMemo(() => graphData?.nodes || [], [graphData])
  const edges = useMemo(() => graphData?.edges || [], [graphData])
  const buildings = useMemo(() => nodes.filter((n) => n.node_type !== 'intersection'), [nodes])

  const demoRouteEdges = useMemo(() => new Set(['e02', 'e14', 'e19', 'e24']), [])

  return (
    <div className={`relative bg-blueprint-grid border border-[var(--border-subtle)] overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 600 450"
        className="w-full h-full block select-none"
        role="img"
        aria-label="Animated architectural campus illustration"
      >
        {/* Stage 1: Survey Grid */}
        {stage >= 1 &&
          [100, 200, 300, 400, 500].map((x) => (
            <line
              key={`sx-${x}`}
              x1={x}
              y1={20}
              x2={x}
              y2={430}
              stroke="var(--accent-active)"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
          ))}

        {/* Stage 2: Perimeter */}
        {stage >= 2 && (
          <polygon
            points={CAMPUS_PERIMETER.map(([x, y]) => `${x},${450 - y}`).join(' ')}
            fill="var(--bg-muted)"
            fillOpacity="0.65"
            stroke="var(--border-strong)"
            strokeWidth="1.8"
          />
        )}

        {/* Stage 3: Pathways */}
        {stage >= 3 &&
          edges.map((e) => {
            if (!e.waypoints || e.waypoints.length < 2) return null
            return (
              <polyline
                key={e.id}
                points={e.waypoints.map(([x, y]) => `${x},${450 - y}`).join(' ')}
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
                strokeOpacity="0.65"
              />
            )
          })}

        {/* Stage 4 & 5: Building Footprints + Extruded Depth */}
        {stage >= 4 &&
          buildings.map((b) => {
            const fp = getBuildingFootprint(b)
            const roof = getExtrudedRoof(fp, 3.5, 4.5)
            return (
              <g key={b.id}>
                <polygon
                  points={fp.map(([x, y]) => `${x},${450 - y}`).join(' ')}
                  fill="var(--bg-primary)"
                  stroke="var(--border-subtle)"
                  strokeWidth="1"
                />
                {stage >= 5 && (
                  <polygon
                    points={roof.map(([x, y]) => `${x},${450 - y}`).join(' ')}
                    fill="var(--bg-surface)"
                    stroke="var(--border-strong)"
                    strokeWidth="1.3"
                  />
                )}
              </g>
            )
          })}

        {/* Stage 6: Demonstration Route */}
        {stage >= 6 &&
          edges
            .filter((e) => demoRouteEdges.has(e.id) && e.waypoints?.length >= 2)
            .map((e) => (
              <polyline
                key={`demo-${e.id}`}
                points={e.waypoints.map(([x, y]) => `${x},${450 - y}`).join(' ')}
                fill="none"
                stroke="var(--accent-active)"
                strokeWidth="3.5"
              />
            ))}

        {/* Stage 7: Source & Destination Activation */}
        {stage >= 7 && (
          <>
            <circle cx="90" cy={450 - 220} r="6.5" fill="var(--accent-success)" stroke="var(--text-primary)" strokeWidth="2" />
            <circle cx="380" cy={450 - 310} r="6.5" fill="var(--accent-warning)" stroke="var(--text-primary)" strokeWidth="2" />
            <circle cx="380" cy={450 - 310} r="13" fill="none" stroke="var(--accent-warning)" strokeWidth="1.2" strokeOpacity="0.6" />
          </>
        )}
      </svg>
    </div>
  )
}
