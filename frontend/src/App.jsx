import { Suspense, lazy, useEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionProvider } from './animations/MotionProvider'
import { AuthProvider } from './context/AuthContext'
import { NavigationProvider } from './context/NavigationContext'
import { ThemeProvider } from './context/ThemeContext'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'
import { apiClient } from './services/apiClient'
import AppShell from './layouts/AppShell'
import WelcomePage from './pages/WelcomePage'

const AlgorithmLabPage = lazy(() => import('./pages/AlgorithmLabPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const ExplorePage = lazy(() => import('./pages/ExplorePage'))
const FavouritesPage = lazy(() => import('./pages/FavouritesPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const NavigatePage = lazy(() => import('./pages/NavigatePage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const SavedRoutesPage = lazy(() => import('./pages/SavedRoutesPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-secondary)] font-mono-tech text-xs tracking-widest uppercase">
          Loading RAAHI module...
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
        <Route path="/reset-password" element={<AuthPage mode="reset" />} />

        <Route element={<AppShell />}>
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/navigate" element={<NavigatePage />} />
          <Route path="/favourites" element={<FavouritesPage />} />
          <Route path="/saved-routes" element={<SavedRoutesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/algorithm-lab" element={<AlgorithmLabPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

function PreferenceSync() {
  const { user, isAuthenticated, accessToken } = useAuth()
  const { updatePreference } = useTheme()
  const syncedUserIdRef = useRef(null)

  useEffect(() => {
    if (!isAuthenticated || !accessToken || !user?.id) {
      syncedUserIdRef.current = null
      return undefined
    }
    if (syncedUserIdRef.current === user.id) return undefined
    let active = true
    apiClient
      .getPreferences(accessToken)
      .then((res) => {
        if (!active) return
        syncedUserIdRef.current = user.id
        const p = res?.data?.preferences
        if (!p) return
        updatePreference({
          theme: p.theme || 'dark',
          reducedMotion: Boolean(p.reduced_motion),
          walkingSpeedMps: Number(p.walking_speed_mps || 1.4),
          accessibleOnly: Boolean(p.accessible_only),
          defaultStartLocationId: p.default_start_location_id || '',
          preferredRouteType: p.preferred_route_type || 'shortest',
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user?.id, isAuthenticated, accessToken, updatePreference])

  return null
}

export default function App() {
  return (
    <ThemeProvider>
      <MotionProvider>
        <AuthProvider>
          <PreferenceSync />
          <NavigationProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </NavigationProvider>
        </AuthProvider>
      </MotionProvider>
    </ThemeProvider>
  )
}
