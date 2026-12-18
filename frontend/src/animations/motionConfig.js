export const DIRECT_EASE = [0.2, 0.85, 0.25, 1]

export const MOTION_TIMINGS = {
  shutterDuration: 0.24,
  hexTransitionMs: 280,
  decodeDurationMs: 320,
  splitFlapStepMs: 45,
  scanlineDurationMs: 550,
  routeDrawMs: 650,
  welcomeSequenceMs: 2400,
  themeWipeMs: 260,
}

export const MOTION_PRESETS = [
  { value: 'full', label: 'Full Motion' },
  { value: 'restrained', label: 'Restrained' },
  { value: 'reduced', label: 'Reduced' },
]

export const PLAYBACK_SPEEDS = [0.5, 1, 2, 4, 8]

export const ROUTE_ANIMATION_MODES = [
  { value: 'marching', label: 'Marching Dashes' },
  { value: 'chevrons', label: 'Chevrons' },
  { value: 'static', label: 'Static' },
]
