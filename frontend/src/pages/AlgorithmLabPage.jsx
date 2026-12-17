import { useEffect, useMemo, useState } from 'react'
import { FastForward, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import MechanicalSelector from '../animations/MechanicalSelector'
import NetworkPropagation from '../animations/NetworkPropagation'
import { reconstructTraceState } from '../animations/traceUtils'
import { PLAYBACK_SPEEDS } from '../animations/motionConfig'
import { useMotion } from '../hooks/useMotion'
import SplitFlap from '../animations/SplitFlap'
import { useNavigation } from '../hooks/useNavigation'
import CampusBlueprintSvg from '../maps/CampusBlueprintSvg'
import { apiClient } from '../services/apiClient'

const COMPLEXITY = {
  bfs: { time: 'O(V + E)', space: 'O(V)', shortest: 'No (min hops only)' },
  dfs: { time: 'O(V + E)', space: 'O(V)', shortest: 'No (connectivity)' },
  dijkstra: { time: 'O((V + E) log V)', space: 'O(V + E)', shortest: 'Yes (min distance)' },
}

export default function AlgorithmLabPage() {
  const { locations, graphData } = useNavigation()
  const { algorithmSpeed, isDocumentHidden } = useMotion()

  const [algorithm, setAlgorithm] = useState('dijkstra')
  const [source, setSource] = useState('main_gate')
  const [destination, setDestination] = useState('cse_dept')
  const [result, setResult] = useState(null)
  const [compareData, setCompareData] = useState(null)
  const [stepIdx, setStepIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speedMultiplier, setSpeedMultiplier] = useState(algorithmSpeed || 1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const trace = useMemo(() => result?.execution_trace || [], [result])

  useEffect(() => {
    if (!playing || trace.length === 0 || isDocumentHidden) return undefined
    const intervalMs = Math.max(35, Math.round(320 / speedMultiplier))
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= trace.length - 1) {
          setPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [playing, speedMultiplier, trace.length, isDocumentHidden])

  const traceState = useMemo(
    () => reconstructTraceState(trace, stepIdx, result),
    [trace, stepIdx, result],
  )

  const handleRun = async () => {
    setLoading(true)
    setError('')
    setPlaying(false)
    setStepIdx(0)
    try {
      const [algoRes, compRes] = await Promise.all([
        apiClient.runAlgorithm(algorithm, { source, destination, trace: true }),
        apiClient.compareAlgorithms({ source, destination, trace: false }),
      ])
      setResult(algoRes.data)
      setCompareData(compRes.data?.results || null)
    } catch (err) {
      setError(err.message || 'Algorithm execution failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold">Algorithm Lab</h1>
          <p className="font-mono-tech text-xs text-[var(--text-secondary)]">
            LIVE PYTHON EXECUTION TRACES · BFS · DFS · DIJKSTRA
          </p>
        </div>
        <SplitFlap value={algorithm.toUpperCase()} length={8} className="text-xs" />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <MechanicalSelector
            label="Algorithm"
            value={algorithm}
            onChange={(val) => {
              setAlgorithm(val)
              setPlaying(false)
              setStepIdx(0)
            }}
            options={[
              { value: 'bfs', label: 'BFS' },
              { value: 'dfs', label: 'DFS' },
              { value: 'dijkstra', label: 'Dijkstra' },
            ]}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="lab-src" className="block font-mono-tech text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                Source
              </label>
              <select
                id="lab-src"
                value={source}
                onChange={(e) => {
                  setSource(e.target.value)
                  setPlaying(false)
                }}
                className="w-full px-2 py-1.5 text-xs bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lab-dst" className="block font-mono-tech text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                Destination
              </label>
              <select
                id="lab-dst"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value)
                  setPlaying(false)
                }}
                className="w-full px-2 py-1.5 text-xs bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRun}
            disabled={loading}
            className="w-full py-2.5 bg-[var(--accent-active)] text-[var(--accent-active-ink)] text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Running Algorithm...' : `Run ${algorithm.toUpperCase()}`}
          </button>

          {error && (
            <div role="alert" className="p-2.5 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs text-[var(--accent-warning)]">
              {error}
            </div>
          )}

          {/* Playback Controls */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between font-mono-tech text-xs">
              <span className="text-[var(--text-secondary)]">TRACE STEP</span>
              <span>{trace.length ? `${stepIdx + 1} / ${trace.length}` : '0 / 0'}</span>
            </div>

            <div className="grid grid-cols-5 gap-1">
              <button
                type="button"
                aria-label="Restart trace"
                onClick={() => {
                  setPlaying(false)
                  setStepIdx(0)
                }}
                disabled={!trace.length}
                className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex justify-center cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Previous step"
                onClick={() => {
                  setPlaying(false)
                  setStepIdx((i) => Math.max(0, i - 1))
                }}
                disabled={!trace.length || stepIdx === 0}
                className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex justify-center cursor-pointer disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={playing ? 'Pause trace' : 'Play trace'}
                onClick={() => setPlaying((p) => !p)}
                disabled={!trace.length}
                className="p-2 bg-[var(--accent-active)] text-[var(--accent-active-ink)] flex justify-center cursor-pointer disabled:opacity-40"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                aria-label="Next step"
                onClick={() => {
                  setPlaying(false)
                  setStepIdx((i) => Math.min(trace.length - 1, i + 1))
                }}
                disabled={!trace.length || stepIdx >= trace.length - 1}
                className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex justify-center cursor-pointer disabled:opacity-40"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Jump to result"
                onClick={() => {
                  setPlaying(false)
                  setStepIdx(Math.max(0, trace.length - 1))
                }}
                disabled={!trace.length}
                className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex justify-center cursor-pointer disabled:opacity-40"
              >
                <FastForward className="w-4 h-4" />
              </button>
            </div>

            <MechanicalSelector
              label="Playback Speed"
              value={speedMultiplier}
              onChange={setSpeedMultiplier}
              options={PLAYBACK_SPEEDS.map((s) => ({ value: s, label: `${s}x` }))}
            />
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] font-mono-tech text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">TIME COMPLEXITY</span>
              <span>{COMPLEXITY[algorithm].time}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">SPACE COMPLEXITY</span>
              <span>{COMPLEXITY[algorithm].space}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">SHORTEST GUARANTEE</span>
              <span>{COMPLEXITY[algorithm].shortest}</span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-8 space-y-4">
          <CampusBlueprintSvg
            graphData={graphData}
            sourceId={source}
            destinationId={destination}
            currentNodeId={traceState.currentNode}
            visitedNodeIds={traceState.visitedNodes}
            activeEdgeIds={traceState.showFinalPath ? result?.edge_ids || [] : []}
            blockedEdgeIds={traceState.blockedEdges}
            className="h-[320px] sm:h-[380px]"
          />

          <div className="flex flex-wrap gap-4 px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono-tech text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[var(--bg-surface)] border border-[var(--text-secondary)] inline-block" />
              Unvisited
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[var(--accent-active)] inline-block" />
              Current Processing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[var(--accent-success)] inline-block" />
              Final Path / Source
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[var(--accent-warning)] inline-block" />
              Blocked / Destination
            </span>
          </div>

          <NetworkPropagation traceState={traceState} algorithm={algorithm} />

          {compareData && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2">
              <h2 className="font-display text-sm font-bold uppercase">
                Algorithm Comparison (Identical Graph)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono-tech text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-1.5 pr-3">Algorithm</th>
                      <th className="py-1.5 pr-3">Distance</th>
                      <th className="py-1.5 pr-3">Edges</th>
                      <th className="py-1.5 pr-3">Explored</th>
                      <th className="py-1.5">Time (ms)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {['dijkstra', 'bfs', 'dfs'].map((k) => {
                      const row = compareData[k]
                      return (
                        <tr key={k}>
                          <td className="py-1.5 pr-3 font-semibold">{row.algorithm}</td>
                          <td className="py-1.5 pr-3">{row.distance_meters} m</td>
                          <td className="py-1.5 pr-3">{row.segment_count}</td>
                          <td className="py-1.5 pr-3">{row.nodes_explored}</td>
                          <td className="py-1.5">{row.execution_time_ms}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
