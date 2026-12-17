import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reconstructTraceState } from './traceUtils'
import RouteReplay from './RouteReplay'
import { computeRemainingMetrics, interpolateAlongRoute } from './routeReplayUtils'

afterEach(() => {
  cleanup()
})

describe('Phase 8 Motion, Trace Reconstruction & Route Replay', () => {
  it('interpolates coordinates accurately along multi-segment routes', () => {
    const coords = [
      [0, 0],
      [0, 100],
      [100, 100],
    ]
    expect(interpolateAlongRoute(coords, 0)).toEqual([0, 0])
    expect(interpolateAlongRoute(coords, 0.5)).toEqual([0, 100])
    expect(interpolateAlongRoute(coords, 0.75)).toEqual([50, 100])
    expect(interpolateAlongRoute(coords, 1)).toEqual([100, 100])
    expect(interpolateAlongRoute([], 0.5)).toBeNull()
  })

  it('computes remaining distance, duration, and active instruction index', () => {
    const route = {
      distance_meters: 334,
      estimated_time_seconds: 238,
      instructions: [{ step: 1 }, { step: 2 }, { step: 3 }, { step: 4 }],
    }
    expect(computeRemainingMetrics(route, 0)).toEqual({
      remainingMeters: 334,
      remainingSeconds: 238,
      activeInstructionIndex: 0,
    })
    expect(computeRemainingMetrics(route, 0.5)).toEqual({
      remainingMeters: 167,
      remainingSeconds: 119,
      activeInstructionIndex: 2,
    })
    expect(computeRemainingMetrics(route, 1)).toEqual({
      remainingMeters: 0,
      remainingSeconds: 0,
      activeInstructionIndex: 3,
    })
  })

  it('reconstructs deterministic algorithm state and supports stepping backward', () => {
    const trace = [
      { event_type: 'algorithm_started', current_node: 'main_gate', updated_distance: 0 },
      { event_type: 'node_visited', current_node: 'main_gate' },
      { event_type: 'blocked_edge_ignored', current_node: 'main_gate', neighbor_node: 'jct_plaza', edge_id: 'e02' },
      { event_type: 'distance_updated', current_node: 'main_gate', neighbor_node: 'auditorium', edge_id: 'e08', updated_distance: 145 },
      { event_type: 'node_visited', current_node: 'auditorium' },
    ]

    const step1 = reconstructTraceState(trace, 1, { success: true })
    expect(step1.visitedNodes).toEqual(['main_gate'])
    expect(step1.blockedEdges).toEqual([])
    expect(step1.showFinalPath).toBe(false)

    const step4 = reconstructTraceState(trace, 4, { success: true })
    expect(step4.visitedNodes).toEqual(['main_gate', 'auditorium'])
    expect(step4.blockedEdges).toEqual(['e02'])
    expect(step4.distances.auditorium).toBe(145)
    expect(step4.showFinalPath).toBe(true)

    // Stepping backward restores exact earlier state
    const backTo2 = reconstructTraceState(trace, 2, { success: true })
    expect(backTo2.visitedNodes).toEqual(['main_gate'])
    expect(backTo2.blockedEdges).toEqual(['e02'])
    expect(backTo2.distances.auditorium).toBeUndefined()

    // Handles empty/missing trace safely
    const empty = reconstructTraceState([], 0, { success: false, metadata: { trace_truncated: true } })
    expect(empty.isTruncated).toBe(true)
    expect(empty.visitedNodes).toEqual([])
  })

  it('renders RouteReplay controls and handles play/pause/speed/exit', () => {
    const onPlayPause = vi.fn()
    const onChangeSpeed = vi.fn()
    const onExit = vi.fn()

    render(
      <RouteReplay
        routeResult={{
          distance_meters: 334,
          estimated_time_seconds: 238,
          instructions: [{ step: 1, text: 'Start at Main Gate.' }],
        }}
        progress={0.25}
        playing={false}
        speed={1}
        followCamera={true}
        onPlayPause={onPlayPause}
        onRestart={vi.fn()}
        onPrevStep={vi.fn()}
        onNextStep={vi.fn()}
        onChangeSpeed={onChangeSpeed}
        onToggleFollow={vi.fn()}
        onExit={onExit}
      />,
    )

    expect(screen.getByText(/SIMULATED ROUTE PREVIEW — NO LIVE GPS/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Play replay/i }))
    expect(onPlayPause).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: '2x' }))
    expect(onChangeSpeed).toHaveBeenCalledWith(2)

    fireEvent.click(screen.getByRole('button', { name: /Exit route preview/i }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })
})
