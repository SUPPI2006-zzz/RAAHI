import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionProvider } from './animations/MotionProvider'
import { AuthProvider } from './context/AuthContext'
import { NavigationProvider } from './context/NavigationContext'
import { ThemeProvider } from './context/ThemeContext'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'
import { apiClient } from './services/apiClient'
import AppShell from './layouts/AppShell'
import AlgorithmLabPage from './pages/AlgorithmLabPage'
import AuthPage from './pages/AuthPage'
import ExplorePage from './pages/ExplorePage'
import FavouritesPage from './pages/FavouritesPage'
import HistoryPage from './pages/HistoryPage'
import NavigatePage from './pages/NavigatePage'
import ProfilePage from './pages/ProfilePage'
import SavedRoutesPage from './pages/SavedRoutesPage'
import SettingsPage from './pages/SettingsPage'
import WelcomePage from './pages/WelcomePage'

export function AppRoutes() {
  return (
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
  )
}

function PreferenceSync() {
  const { isAuthenticated, accessToken } = useAuth()
  const { updatePreference } = useTheme()

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return undefined
    let active = true
    apiClient
      .getPreferences(accessToken)
      .then((res) => {
        if (!active) return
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
  }, [isAuthenticated, accessToken, updatePreference])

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
