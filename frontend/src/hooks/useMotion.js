import { useContext } from 'react'
import { MotionContext } from '../animations/MotionContextObject'

export function useMotion() {
  const ctx = useContext(MotionContext)
  if (!ctx) {
    return {
      reducedMotion: false,
      disableDecorative: false,
      routeAnimationStyle: 'marching',
      algorithmSpeed: 1,
      followReplayCamera: true,
      isDocumentHidden: false,
      shouldAnimateDecorative: true,
      shouldAnimateFunctional: true,
      updateMotionSetting: () => {},
    }
  }
  return ctx
}
