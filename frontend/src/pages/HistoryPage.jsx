import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bookmark, History, Navigation, Trash2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useNavigation } from '../hooks/useNavigation'
import { apiClient } from '../services/apiClient'

function groupByDate(entries) {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const oneDay = 86400000

  const groups = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    'Older Journeys': [],
  }

  for (const item of entries) {
    const t = new Date(item.created_at).getTime()
    if (t >= startOfToday) groups.Today.push(item)
    else if (t >= startOfToday - oneDay) groups.Yesterday.push(item)
    else if (t >= startOfToday - 7 * oneDay) groups['Previous 7 Days'].push(item)
    else groups['Older Journeys'].push(item)
  }
  return groups
}

export default function HistoryPage() {
  const navigate = useNavigate()
  const { isAuthenticated, accessToken } = useAuth()
  const { guestHistory, setGuestHistory, setSourceId, setDestinationId, calculateRoute } =
    useNavigation()

  const [cloudHistory, setCloudHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [filterText, setFilterText] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return
    setLoading(true)
    apiClient
      .getHistory(accessToken)
      .then((res) => setCloudHistory(res?.data?.history || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isAuthenticated, accessToken])

  const entries = useMemo(() => {
    const base = isAuthenticated ? cloudHistory : guestHistory
    const q = filterText.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (item) =>
        item.source_location_id.toLowerCase().includes(q) ||
        item.destination_location_id.toLowerCase().includes(q) ||
        (item.algorithm || '').toLowerCase().includes(q),
    )
  }, [isAuthenticated, cloudHistory, guestHistory, filterText])
  const grouped = useMemo(() => groupByDate(entries), [entries])

  const handleRecalculate = async (item) => {
    setSourceId(item.source_location_id)
    setDestinationId(item.destination_location_id)
    await calculateRoute({
      source: item.source_location_id,
      destination: item.destination_location_id,
      accessibleOnly: Boolean(item.accessible_only),
    })
    navigate('/navigate')
  }

  const handleSave = async (item) => {
    if (!isAuthenticated || !accessToken) {
      navigate('/login')
      return
    }
    try {
      await apiClient.saveRoute(accessToken, {
        name: `${item.source_location_id} → ${item.destination_location_id}`,
        source_location_id: item.source_location_id,
        destination_location_id: item.destination_location_id,
        accessible_only: Boolean(item.accessible_only),
        algorithm: item.algorithm || 'Dijkstra',
        distance_meters: item.distance_meters,
        estimated_time_seconds: item.estimated_time_seconds,
        path_node_ids: item.path_node_ids || [],
      })
      setStatusMsg('Journey saved to Saved Routes.')
    } catch (err) {
      setStatusMsg(err.message)
    }
  }

  const handleDelete = async (id) => {
    if (isAuthenticated && accessToken) {
      await apiClient.deleteHistory(accessToken, id).catch(() => {})
      setCloudHistory((prev) => prev.filter((item) => item.id !== id))
    } else {
      const next = guestHistory.filter((item) => item.id !== id)
      setGuestHistory(next)
      try {
        localStorage.setItem('raahi_guest_history_v1', JSON.stringify(next))
      } catch {
        // ignore
      }
    }
  }

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold">Navigation History</h1>
          <p className="font-mono-tech text-xs text-[var(--text-secondary)]">
            {isAuthenticated ? 'SYNCED ACCOUNT JOURNEYS' : 'LOCAL SESSION JOURNEYS (GUEST)'}
          </p>
        </div>
        {statusMsg && (
          <span className="font-mono-tech text-xs text-[var(--accent-success)]">{statusMsg}</span>
        )}
      </header>

      <div>
        <input
          type="search"
          aria-label="Filter journey history"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter by building or algorithm..."
          className="w-full sm:w-80 px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
        />
      </div>

      {loading ? (
        <div className="text-xs font-mono-tech text-[var(--text-secondary)]">Loading history...</div>
      ) : entries.length === 0 ? (
        <div className="p-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-2">
          <History className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <div className="text-sm text-[var(--text-secondary)]">
            No navigation history recorded yet. Calculate a route to log your journey.
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([label, items]) =>
            items.length > 0 ? (
              <section key={label} className="space-y-2">
                <h2 className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-active)]">
                  {label} ({items.length})
                </h2>
                <div className="border-l-2 border-[var(--border-strong)] pl-4 space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="relative bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-5 w-2.5 h-2.5 bg-[var(--accent-active)] border border-[var(--bg-primary)]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[var(--text-primary)]">
                          {item.source_location_id} → {item.destination_location_id}
                        </div>
                        <div className="font-mono-tech text-xs text-[var(--text-secondary)] mt-0.5">
                          {item.distance_meters} m · ~{Math.round(item.estimated_time_seconds)}s · {item.algorithm} ·{' '}
                          {new Date(item.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRecalculate(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-strong)] text-[var(--accent-active)] cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Recalculate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave(item)}
                          title="Save route"
                          className="p-1.5 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-success)] cursor-pointer"
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete history entry"
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-[var(--accent-warning)] hover:bg-[var(--bg-muted)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null,
          )}
        </div>
      )}
    </div>
  )
}
