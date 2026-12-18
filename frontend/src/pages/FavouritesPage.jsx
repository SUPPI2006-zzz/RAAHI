import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, Plus, Star, Trash2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useNavigation } from '../hooks/useNavigation'
import { apiClient } from '../services/apiClient'

export default function FavouritesPage() {
  const { isAuthenticated, accessToken } = useAuth()
  const { locations, setDestinationId } = useNavigation()

  const [favourites, setFavourites] = useState([])
  const [selectedLocId, setSelectedLocId] = useState('central_library')
  const [label, setLabel] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return
    setLoading(true)
    apiClient
      .getFavourites(accessToken)
      .then((res) => setFavourites(res?.data?.favourites || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [isAuthenticated, accessToken])

  const handleAdd = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await apiClient.addFavourite(accessToken, {
        location_id: selectedLocId,
        label: label.trim() || null,
      })
      setFavourites((prev) => [res.data.favourite, ...prev])
      setLabel('')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = async (id) => {
    setError('')
    try {
      await apiClient.deleteFavourite(accessToken, id)
      setFavourites((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-8 space-y-4 shadow-[var(--shadow-md)]">
          <Star className="w-6 h-6 text-[var(--accent-active)]" />
          <h1 className="font-display text-2xl font-bold">Favourite Locations</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Sign in with your RAAHI account to save favourite campus buildings and sync them across devices.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-active)] text-[#04101d] text-sm font-semibold shadow-[var(--shadow-sm)] hover:opacity-95 transition-opacity"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Save Favourites</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-2xl font-bold">Favourite Locations</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Quick-access campus places synced to your account
        </p>
      </header>

      <form onSubmit={handleAdd} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end shadow-[var(--shadow-sm)]">
        <div className="sm:col-span-5">
          <label htmlFor="fav-loc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Campus Location
          </label>
          <select
            id="fav-loc"
            value={selectedLocId}
            onChange={(e) => setSelectedLocId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
          >
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="fav-label" className="block font-mono-tech text-[11px] uppercase text-[var(--text-secondary)] mb-1">
            Custom Label (Optional)
          </label>
          <input
            id="fav-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Morning Study"
            className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
          />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 py-2 bg-[var(--accent-active)] text-[var(--accent-active-ink)] text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      {error && (
        <div role="alert" className="p-3 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs text-[var(--accent-warning)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-xs font-mono-tech text-[var(--text-secondary)]">Loading favourites...</div>
      ) : favourites.length === 0 ? (
        <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-secondary)]">
          No favourite locations saved yet.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {favourites.map((fav) => (
            <li key={fav.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-sm text-[var(--text-primary)]">
                  {fav.label || fav.location_id}
                </div>
                <div className="font-mono-tech text-xs text-[var(--text-secondary)]">
                  LOCATION_ID: {fav.location_id}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/navigate"
                  onClick={() => setDestinationId(fav.location_id)}
                  className="px-3 py-1.5 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-strong)] text-[var(--accent-active)]"
                >
                  Navigate
                </Link>
                <button
                  type="button"
                  aria-label={`Remove ${fav.location_id}`}
                  onClick={() => handleDelete(fav.id)}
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
