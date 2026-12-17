import { useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './ThemeContextObject'

const STORAGE_KEY = 'raahi_preferences_v1'

const DEFAULT_PREFS = {
  theme: 'dark',
  reducedMotion: false,
  walkingSpeedMps: 1.4,
  accessibleOnly: false,
  defaultStartLocationId: '',
  preferredRouteType: 'shortest',
  distanceUnit: 'm',
}

function loadLocalPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PREFS
  }
}

export function ThemeProvider({ children }) {
  const [preferences, setPreferences] = useState(loadLocalPrefs)
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  )

  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolvedTheme =
    preferences.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : preferences.theme

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme)
    document.documentElement.setAttribute(
      'data-reduced-motion',
      String(Boolean(preferences.reducedMotion)),
    )
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
    } catch {
      // Ignore storage quota errors
    }
  }, [preferences, resolvedTheme])

  const updatePreference = (patch) => {
    setPreferences((prev) => ({ ...prev, ...patch }))
  }

  const value = useMemo(
    () => ({
      preferences,
      resolvedTheme,
      updatePreference,
    }),
    [preferences, resolvedTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
