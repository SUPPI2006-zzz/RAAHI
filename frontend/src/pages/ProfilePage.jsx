import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, LogOut, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { apiClient } from '../services/apiClient'

export default function ProfilePage() {
  const { isAuthenticated, user, accessToken, signOut } = useAuth()
  const [fullName, setFullName] = useState('')
  const [counts, setCounts] = useState({ favourites: 0, savedRoutes: 0, history: 0 })
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return
    Promise.allSettled([
      apiClient.getProfile(accessToken),
      apiClient.getFavourites(accessToken),
      apiClient.getSavedRoutes(accessToken),
      apiClient.getHistory(accessToken),
    ]).then(([prof, favs, sr, hist]) => {
      if (prof.status === 'fulfilled') {
        setFullName(prof.value?.data?.profile?.full_name || '')
      }
      setCounts({
        favourites: favs.status === 'fulfilled' ? favs.value?.data?.count || 0 : 0,
        savedRoutes: sr.status === 'fulfilled' ? sr.value?.data?.count || 0 : 0,
        history: hist.status === 'fulfilled' ? hist.value?.data?.count || 0 : 0,
      })
    })
  }, [isAuthenticated, accessToken])

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage('')
    try {
      await apiClient.updateProfile(accessToken, { full_name: fullName.trim() })
      setMessage('Profile updated.')
    } catch (err) {
      setMessage(err.message)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-8 space-y-4 shadow-[var(--shadow-md)]">
          <User className="w-6 h-6 text-[var(--accent-active)]" />
          <h1 className="font-display text-2xl font-bold">User Profile</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            You are currently navigating in Guest Mode. Sign in to view your profile and synced navigation counts.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-active)] text-[#04101d] text-sm font-semibold shadow-[var(--shadow-sm)] hover:opacity-95 transition-opacity"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">User Profile</h1>
          <p className="text-sm text-[var(--text-secondary)]">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-warning)] hover:border-[var(--accent-warning)] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-[var(--shadow-sm)]">
          <div className="text-xs font-medium text-[var(--text-muted)]">Favourites</div>
          <div className="text-2xl font-display font-bold text-[var(--accent-active)] mt-1">{counts.favourites}</div>
        </div>
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-[var(--shadow-sm)]">
          <div className="text-xs font-medium text-[var(--text-muted)]">Saved Routes</div>
          <div className="text-2xl font-display font-bold text-[var(--accent-success)] mt-1">{counts.savedRoutes}</div>
        </div>
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-[var(--shadow-sm)]">
          <div className="text-[10px] text-[var(--text-muted)] uppercase">History</div>
          <div className="text-2xl font-bold text-[var(--text-primary)]">{counts.history}</div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
        <div>
          <label htmlFor="prof-name" className="block font-mono-tech text-[11px] uppercase text-[var(--text-secondary)] mb-1">
            Display Name
          </label>
          <input
            id="prof-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
          />
        </div>
        {message && <div className="text-xs text-[var(--accent-success)]">{message}</div>}
        <button
          type="submit"
          className="px-4 py-2 bg-[var(--accent-active)] text-[var(--accent-active-ink)] text-sm font-semibold cursor-pointer"
        >
          Save Profile
        </button>
      </form>
    </div>
  )
}
