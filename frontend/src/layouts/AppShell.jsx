import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bookmark,
  Compass,
  Cpu,
  History,
  Map,
  Menu,
  Moon,
  Navigation,
  Settings,
  Star,
  Sun,
  User,
  X,
} from 'lucide-react'
import DigitalShutter from '../animations/DigitalShutter'
import ThemeWipe from '../animations/ThemeWipe'
import RaahiLogo from '../components/RaahiLogo'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'

const NAV_ITEMS = [
  { to: '/explore', label: 'Explore', icon: Map },
  { to: '/navigate', label: 'Navigate', icon: Navigation },
  { to: '/saved-routes', label: 'Saved Routes', icon: Bookmark },
  { to: '/favourites', label: 'Favourites', icon: Star },
  { to: '/history', label: 'History', icon: History },
  { to: '/algorithm-lab', label: 'Algorithm Lab', icon: Cpu },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function AppShell() {
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()
  const { resolvedTheme, updatePreference } = useTheme()
  const [moreOpen, setMoreOpen] = useState(false)
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )

  useEffect(() => {
    const onOffline = () => setIsOffline(true)
    const onOnline = () => setIsOffline(false)
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  const toggleTheme = () => {
    updatePreference({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      <ThemeWipe />
      {/* Desktop Fixed Opaque Navigation Rail */}
      <aside
        aria-label="Primary Navigation"
        className="hidden lg:flex lg:flex-col lg:w-[var(--rail-width)] lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] z-[var(--z-nav)]"
      >
        <div className="px-4 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <NavLink to="/" className="focus-visible:outline-2">
            <RaahiLogo size={28} />
          </NavLink>
        </div>

        <nav className="flex-1 py-3 overflow-y-auto">
          <ul className="space-y-0.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 text-sm font-medium border-l-2 transition-colors duration-100 ${
                      isActive
                        ? 'border-[var(--accent-active)] bg-[var(--bg-elevated)] text-[var(--accent-active)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono-tech uppercase bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span>Theme: {resolvedTheme}</span>
            {resolvedTheme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-[var(--accent-active)]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--accent-active)]" />
            )}
          </button>

          <div className="px-3 py-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs">
            <div className="font-mono-tech uppercase text-[10px] text-[var(--text-muted)]">
              Session Mode
            </div>
            <div className="truncate font-medium text-[var(--text-primary)] mt-0.5">
              {isAuthenticated ? user?.email : 'Guest Navigator'}
            </div>
            {!isAuthenticated && (
              <NavLink
                to="/login"
                className="inline-block mt-1 font-mono-tech text-[11px] text-[var(--accent-active)] hover:underline"
              >
                Sign in →
              </NavLink>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-[var(--z-nav)] h-[var(--topbar-height)] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-3 flex items-center justify-between">
        <NavLink to="/">
          <RaahiLogo size={24} compact />
        </NavLink>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label={moreOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="p-2 bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
          >
            {moreOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Secondary Drawer */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[var(--topbar-height)] bottom-[var(--mobile-nav-height)] z-[var(--z-modal)] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] overflow-y-auto p-4">
          <div className="font-mono-tech text-[11px] uppercase text-[var(--text-muted)] mb-2">
            All Destinations
          </div>
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 text-sm font-medium border ${
                      isActive
                        ? 'border-[var(--accent-active)] bg-[var(--bg-elevated)] text-[var(--accent-active)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          {!isAuthenticated && (
            <NavLink
              to="/login"
              onClick={() => setMoreOpen(false)}
              className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-semibold text-sm"
            >
              <Compass className="w-4 h-4" />
              <span>Sign In / Register</span>
            </NavLink>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-[var(--rail-width)] pb-[var(--mobile-nav-height)] lg:pb-0 min-w-0">
        {isOffline && (
          <div
            role="status"
            className="px-4 py-2 bg-[var(--accent-warning)] text-[var(--accent-warning-ink)] font-mono-tech text-xs uppercase text-center"
          >
            Network connection lost — some live routing and cloud sync features may be unavailable.
          </div>
        )}
        <DigitalShutter routeKey={location.pathname}>
          <Outlet />
        </DigitalShutter>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Primary Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 h-[var(--mobile-nav-height)] bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] z-[var(--z-nav)] grid grid-cols-5"
      >
        {[
          { to: '/explore', label: 'Explore', icon: Map },
          { to: '/navigate', label: 'Route', icon: Navigation },
          { to: '/algorithm-lab', label: 'Lab', icon: Cpu },
          { to: '/saved-routes', label: 'Saved', icon: Bookmark },
          { to: '/settings', label: 'Settings', icon: Settings },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-medium border-t-2 ${
                isActive
                  ? 'border-[var(--accent-active)] text-[var(--accent-active)] bg-[var(--bg-elevated)]'
                  : 'border-transparent text-[var(--text-secondary)]'
              }`
            }
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
