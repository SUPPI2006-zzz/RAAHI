import { useState } from 'react'
import { LogOut } from 'lucide-react'
import MechanicalSelector from '../animations/MechanicalSelector'
import {
  MOTION_PRESETS,
  PLAYBACK_SPEEDS,
  ROUTE_ANIMATION_MODES,
} from '../animations/motionConfig'
import { useTheme } from '../hooks/useTheme'
import { useNavigation } from '../hooks/useNavigation'
import { useAuth } from '../hooks/useAuth'
import { apiClient } from '../services/apiClient'

export default function SettingsPage() {
  const { preferences, updatePreference } = useTheme()
  const { locations } = useNavigation()
  const { isAuthenticated, accessToken, signOut } = useAuth()
  const [syncMessage, setSyncMessage] = useState('')

  const handlePatch = async (patch, dbPatch = null) => {
    updatePreference(patch)
    if (isAuthenticated && accessToken && dbPatch) {
      try {
        await apiClient.updatePreferences(accessToken, dbPatch)
        setSyncMessage('Preferences synced to account.')
      } catch {
        setSyncMessage('Saved locally (cloud sync unavailable).')
      }
    }
  }

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Settings</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Customize appearance, motion comfort, and routing defaults
          </p>
        </div>
        {syncMessage && (
          <span className="text-xs font-medium text-[var(--accent-success)]">{syncMessage}</span>
        )}
      </header>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5 shadow-[var(--shadow-sm)]">
        <MechanicalSelector
          label="Color Theme"
          value={preferences.theme}
          onChange={(val) => handlePatch({ theme: val }, { theme: val })}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
            { value: 'system', label: 'System' },
          ]}
        />

        <MechanicalSelector
          label="Motion Preset"
          value={preferences.reducedMotion ? 'reduced' : preferences.motionPreset || 'full'}
          onChange={(val) =>
            handlePatch(
              { motionPreset: val, reducedMotion: val === 'reduced' },
              { reduced_motion: val === 'reduced' },
            )
          }
          options={MOTION_PRESETS}
        />

        <MechanicalSelector
          label="Decorative Animations (Contours / Voronoi / ASCII)"
          value={Boolean(preferences.disableDecorativeAnimations)}
          onChange={(val) => handlePatch({ disableDecorativeAnimations: val })}
          options={[
            { value: false, label: 'Enabled' },
            { value: true, label: 'Disabled' },
          ]}
        />

        <MechanicalSelector
          label="Route Path Pattern"
          value={preferences.routeAnimationStyle || 'marching'}
          onChange={(val) => handlePatch({ routeAnimationStyle: val })}
          options={ROUTE_ANIMATION_MODES}
        />

        <MechanicalSelector
          label="Default Algorithm Playback Speed"
          value={Number(preferences.algorithmSpeed || 1)}
          onChange={(val) => handlePatch({ algorithmSpeed: val })}
          options={PLAYBACK_SPEEDS.map((s) => ({ value: s, label: `${s}x` }))}
        />

        <MechanicalSelector
          label="Route Replay Camera Follow"
          value={preferences.followReplayCamera !== false}
          onChange={(val) => handlePatch({ followReplayCamera: val })}
          options={[
            { value: true, label: 'Auto-Follow' },
            { value: false, label: 'Manual Pan' },
          ]}
        />

        <MechanicalSelector
          label="Distance Units"
          value={preferences.distanceUnit}
          onChange={(val) => handlePatch({ distanceUnit: val })}
          options={[
            { value: 'm', label: 'Meters (m)' },
            { value: 'km', label: 'Kilometers (km)' },
          ]}
        />

        <MechanicalSelector
          label="Preferred Route Type"
          value={preferences.preferredRouteType}
          onChange={(val) =>
            handlePatch({ preferredRouteType: val }, { preferred_route_type: val })
          }
          options={[
            { value: 'shortest', label: 'Shortest' },
            { value: 'accessible', label: 'Accessible' },
            { value: 'minimum_hops', label: 'Min Hops' },
          ]}
        />

        <div>
          <label htmlFor="pref-speed" className="block font-mono-tech text-[11px] uppercase text-[var(--text-secondary)] mb-1">
            Walking Speed Estimate: {preferences.walkingSpeedMps} m/s
          </label>
          <input
            id="pref-speed"
            type="range"
            min="0.6"
            max="2.4"
            step="0.1"
            value={preferences.walkingSpeedMps}
            onChange={(e) => {
              const speed = parseFloat(e.target.value)
              handlePatch({ walkingSpeedMps: speed }, { walking_speed_mps: speed })
            }}
            className="w-full"
          />
        </div>

        <div>
          <label htmlFor="pref-start" className="block font-mono-tech text-[11px] uppercase text-[var(--text-secondary)] mb-1">
            Default Starting Location
          </label>
          <select
            id="pref-start"
            value={preferences.defaultStartLocationId}
            onChange={(e) =>
              handlePatch(
                { defaultStartLocationId: e.target.value },
                { default_start_location_id: e.target.value || null },
              )
            }
            className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
          >
            <option value="">None (ask each session)</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.accessibleOnly}
            onChange={(e) =>
              handlePatch(
                { accessibleOnly: e.target.checked },
                { accessible_only: e.target.checked },
              )
            }
          />
          <span>Always enforce verified accessible pathways</span>
        </label>

        {isAuthenticated && (
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs font-mono-tech uppercase text-[var(--accent-warning)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
