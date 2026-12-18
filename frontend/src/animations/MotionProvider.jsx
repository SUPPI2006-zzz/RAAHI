import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '../hooks/useTheme'
import { MotionContext } from './MotionContextObject'

export function MotionProvider({ children }) {
  const { preferences, updatePreference } = useTheme()
  const [isDocumentHidden, setIsDocumentHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false,
  )

  useEffect(() => {
    const onVisibility = () => setIsDocumentHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const motionPreset = preferences.reducedMotion
    ? 'reduced'
    : preferences.motionPreset || 'full'

  const value = useMemo(
    () => ({
      motionPreset,
      reducedMotion: motionPreset === 'reduced' || Boolean(preferences.reducedMotion),
      isRestrained: motionPreset === 'restrained',
      disableDecorative: Boolean(preferences.disableDecorativeAnimations),
      routeAnimationStyle: preferences.routeAnimationStyle || 'marching',
      algorithmSpeed: Number(preferences.algorithmSpeed || 1),
      followReplayCamera: preferences.followReplayCamera !== false,
      isDocumentHidden,
      shouldAnimateDecorative:
        motionPreset === 'full' &&
        !preferences.reducedMotion &&
        !preferences.disableDecorativeAnimations &&
        !isDocumentHidden,
      shouldAnimateFunctional:
        motionPreset !== 'reduced' && !preferences.reducedMotion && !isDocumentHidden,
      updateMotionSetting: updatePreference,
    }),
    [motionPreset, preferences, isDocumentHidden, updatePreference],
  )

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}
