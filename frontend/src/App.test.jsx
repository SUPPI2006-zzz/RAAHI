import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'
import { AuthProvider } from './context/AuthContext'
import { NavigationProvider } from './context/NavigationContext'
import { ThemeProvider } from './context/ThemeContext'

function renderAt(initialRoute) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <NavigationProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <AppRoutes />
          </MemoryRouter>
        </NavigationProvider>
      </AuthProvider>
    </ThemeProvider>,
  )
}

describe('RAAHI Phase 7 Frontend & Map Integration', () => {
  beforeEach(() => {
    const store = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    })

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const u = String(url)
        if (u.includes('/api/locations/categories')) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: { categories: [{ category: 'academic', count: 2 }] },
            }),
          }
        }
        if (u.includes('/api/locations')) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: {
                locations: [
                  {
                    id: 'main_gate',
                    name: 'Main Gate',
                    category: 'entrance',
                    description: 'Primary gate',
                    coordinates: [90, 220],
                    building_id: 'GATE-01',
                    accessible: true,
                    active: true,
                    node_type: 'building',
                  },
                  {
                    id: 'central_library',
                    name: 'Central Library',
                    category: 'academic',
                    description: 'Library',
                    coordinates: [300, 270],
                    building_id: 'LIB-01',
                    accessible: true,
                    active: true,
                    node_type: 'building',
                  },
                  {
                    id: 'cse_dept',
                    name: 'CSE Department',
                    category: 'academic',
                    description: 'CSE',
                    coordinates: [380, 310],
                    building_id: 'CSE-01',
                    accessible: true,
                    active: true,
                    node_type: 'building',
                  },
                ],
                count: 3,
              },
            }),
          }
        }
        if (u.includes('/api/graph')) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: {
                nodes: [
                  { id: 'main_gate', name: 'Main Gate', category: 'entrance', coordinates: [90, 220], node_type: 'building', accessible: true },
                  { id: 'central_library', name: 'Central Library', category: 'academic', coordinates: [300, 270], node_type: 'building', accessible: true },
                  { id: 'cse_dept', name: 'CSE Department', category: 'academic', coordinates: [380, 310], node_type: 'building', accessible: true },
                ],
                edges: [
                  { id: 'e02', source: 'main_gate', destination: 'central_library', distance: 254, pathway_type: 'walkway', bidirectional: true, blocked: false, accessible: true, waypoints: [[90, 220], [300, 270]] },
                  { id: 'e24', source: 'central_library', destination: 'cse_dept', distance: 90, pathway_type: 'stairs', bidirectional: true, blocked: false, accessible: false, waypoints: [[300, 270], [380, 310]] },
                ],
              },
            }),
          }
        }
        if (u.includes('/api/routes/shortest')) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: {
                algorithm: 'Dijkstra',
                source: 'main_gate',
                destination: 'cse_dept',
                path: ['main_gate', 'jct_plaza', 'garden', 'central_library', 'cse_dept'],
                edge_ids: ['e02', 'e14', 'e19', 'e24'],
                distance_meters: 334,
                estimated_time_seconds: 238.57,
                connections_count: 4,
                route_coordinates: [[90, 220], [300, 270], [380, 310]],
                instructions: [
                  { step: 1, text: 'Start at Main Gate.', distance_meters: 0 },
                  { step: 2, text: 'Arrive at CSE Department.', distance_meters: 334 },
                ],
              },
            }),
          }
        }
        if (u.includes('/api/routes/alternatives')) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: {
                routes: [
                  { route_type: 'Shortest Route', distance_meters: 334, estimated_time_seconds: 238.57, additional_distance_meters: 0, route_coordinates: [[90, 220], [380, 310]], instructions: [] },
                  { route_type: 'First Alternative', distance_meters: 360, estimated_time_seconds: 257.14, additional_distance_meters: 26, route_coordinates: [[90, 220], [380, 310]], instructions: [] },
                  { route_type: 'Second Alternative', distance_meters: 370, estimated_time_seconds: 264.29, additional_distance_meters: 36, route_coordinates: [[90, 220], [380, 310]], instructions: [] },
                ],
              },
            }),
          }
        }
        if (u.includes('/api/routes/recalculate')) {
          const body = JSON.parse(init.body)
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: {
                algorithm: 'Dijkstra',
                source: body.source,
                destination: body.destination,
                path: ['main_gate', 'auditorium', 'admin_block', 'central_library', 'cse_dept'],
                edge_ids: ['e08', 'e09', 'e20', 'e24'],
                distance_meters: 420,
                estimated_time_seconds: 300,
                connections_count: 4,
                route_coordinates: [[90, 220], [140, 350], [380, 310]],
                instructions: [],
              },
            }),
          }
        }
        return { ok: true, json: async () => ({ success: true, data: {} }) }
      }),
    )
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders WelcomePage with RAAHI wordmark, tagline, and guest entry', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getAllByText('Every step, the right way.').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /Explore Campus/i })).toBeInTheDocument()
  })

  it('renders ExplorePage with Leaflet map, mode switching, and building selection', async () => {
    renderAt('/explore')
    expect(await screen.findByRole('heading', { name: 'Explore Campus' })).toBeInTheDocument()
    const matches = await screen.findAllByText(/CSE Department/i)
    expect(matches.length).toBeGreaterThan(0)

    // Switch map representation mode
    const blueprintBtn = screen.getByRole('radio', { name: 'Blueprint' })
    fireEvent.click(blueprintBtn)
    expect(blueprintBtn).toHaveAttribute('aria-checked', 'true')

    const graphBtn = screen.getByRole('radio', { name: 'Graph' })
    fireEvent.click(graphBtn)
    expect(graphBtn).toHaveAttribute('aria-checked', 'true')

    // Click a building in the directory to open LocationDetails
    let dirBtn
    await waitFor(() => {
      dirBtn = screen
        .getAllByText(/CSE Department/i)
        .map((el) => el.closest('button'))
        .find(Boolean)
      expect(dirBtn).toBeTruthy()
    })
    fireEvent.click(dirBtn)
    expect(screen.getAllByRole('button', { name: 'Set as Start' }).length).toBeGreaterThan(0)
  })

  it('calculates shortest route (334m), alternatives (360m, 370m), and blocked reroute (420m)', async () => {
    renderAt('/navigate')
    await screen.findAllByText(/CSE Department/i)

    fireEvent.click(screen.getByRole('button', { name: /Find Route/i }))
    expect((await screen.findAllByText('334 m')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('360 m').length).toBeGreaterThan(0)
    expect(screen.getAllByText('370 m').length).toBeGreaterThan(0)

    // Select alternative route
    fireEvent.click(screen.getByText('First Alternative').closest('button'))
    expect(screen.getAllByText('360 m').length).toBeGreaterThan(0)

    // Block e02 and recalculate -> 420m
    fireEvent.click(screen.getByRole('button', { name: 'Avoid e02' }))
    fireEvent.click(screen.getByRole('button', { name: /Find Route/i }))
    expect((await screen.findAllByText('420 m')).length).toBeGreaterThan(0)

    // Swap endpoints
    const srcSelect = screen.getByLabelText('Starting Location')
    const dstSelect = screen.getByLabelText('Destination')
    const prevSrc = srcSelect.value
    const prevDst = dstSelect.value
    fireEvent.click(screen.getByRole('button', { name: /Swap/i }))
    expect(srcSelect.value).toBe(prevDst)
    expect(dstSelect.value).toBe(prevSrc)
  })

  it('handles backend failure gracefully and recovers on Retry', async () => {
    let fail = true
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        if (fail) {
          return {
            ok: false,
            status: 503,
            json: async () => ({ error: { message: 'Backend unavailable' } }),
          }
        }
        const u = String(url)
        if (u.includes('/api/locations/categories')) {
          return { ok: true, json: async () => ({ success: true, data: { categories: [] } }) }
        }
        if (u.includes('/api/locations')) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              data: {
                locations: [
                  { id: 'main_gate', name: 'Main Gate', category: 'entrance', coordinates: [90, 220], node_type: 'building' },
                ],
                count: 1,
              },
            }),
          }
        }
        return { ok: true, json: async () => ({ success: true, data: { nodes: [], edges: [] } }) }
      }),
    )
    renderAt('/explore')
    expect(await screen.findByText('Backend unavailable')).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => {
      expect(screen.getAllByText('Main Gate').length).toBeGreaterThan(0)
    })
  })

  it('switches theme on SettingsPage and updates data-theme attribute', async () => {
    renderAt('/settings')
    fireEvent.click(await screen.findByRole('radio', { name: 'Light' }))
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })
})
