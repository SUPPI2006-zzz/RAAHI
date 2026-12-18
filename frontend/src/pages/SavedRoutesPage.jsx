import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, LogIn, Navigation, Trash2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useNavigation } from '../hooks/useNavigation'
import { apiClient } from '../services/apiClient'

export default function SavedRoutesPage() {
  const navigate = useNavigate()
  const { isAuthenticated, accessToken } = useAuth()
  const { setSourceId, setDestinationId, calculateRoute } = useNavigation()

  const [routes, setRoutes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return
    setLoading(true)
    apiClient
      .getSavedRoutes(accessToken)
      .then((res) => setRoutes(res?.data?.saved_routes || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [isAuthenticated, accessToken])

  const handleReopen = async (route) => {
    setSourceId(route.source_location_id)
    setDestinationId(route.destination_location_id)
    await calculateRoute({
      source: route.source_location_id,
      destination: route.destination_location_id,
      accessibleOnly: route.accessible_only,
    })
    navigate('/navigate')
  }

  const handleDelete = async (id) => {
    try {
      await apiClient.deleteSavedRoute(accessToken, id)
      setRoutes((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-8 space-y-4 shadow-[var(--shadow-md)]">
          <Bookmark className="w-6 h-6 text-[var(--accent-active)]" />
          <h1 className="font-display text-2xl font-bold">Saved Routes</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Sign in with your RAAHI account to store frequently used campus routes for one-click reopening.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-active)] text-[#04101d] text-sm font-semibold shadow-[var(--shadow-sm)] hover:opacity-95 transition-opacity"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to View Saved Routes</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-2xl font-bold">Saved Routes</h1>
        <p className="font-mono-tech text-xs text-[var(--text-secondary)]">
          FREQUENT JOURNEYS // ONE-CLICK RECALCULATION
        </p>
      </header>

      {error && (
        <div role="alert" className="p-3 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs text-[var(--accent-warning)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-xs font-mono-tech text-[var(--text-secondary)]">Loading saved routes...</div>
      ) : routes.length === 0 ? (
        <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-secondary)]">
          No saved routes yet. Calculate a route on the Navigate page to save it.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {routes.map((r) => (
            <li key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-medium text-sm text-[var(--text-primary)]">{r.name}</div>
                <div className="font-mono-tech text-xs text-[var(--text-secondary)]">
                  {r.source_location_id} → {r.destination_location_id} · {r.distance_meters} m · {r.algorithm}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReopen(r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-semibold cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Reopen</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${r.name}`}
                  onClick={() => handleDelete(r.id)}
                  className="p-1.5 text-[var(--accent-warning)] hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
