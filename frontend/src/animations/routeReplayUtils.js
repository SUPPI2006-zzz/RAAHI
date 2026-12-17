/**
 * Pure route replay interpolation and remaining-metric helpers.
 */

export function interpolateAlongRoute(latLngs, progress) {
  if (!Array.isArray(latLngs) || latLngs.length === 0) return null
  if (latLngs.length === 1 || progress <= 0) return latLngs[0]
  if (progress >= 1) return latLngs[latLngs.length - 1]

  const segmentLengths = []
  let totalLength = 0
  for (let i = 0; i < latLngs.length - 1; i += 1) {
    const [aLat, aLng] = latLngs[i]
    const [bLat, bLng] = latLngs[i + 1]
    const len = Math.hypot(bLat - aLat, bLng - aLng)
    segmentLengths.push(len)
    totalLength += len
  }

  if (totalLength === 0) return latLngs[0]

  const targetDist = progress * totalLength
  let accumulated = 0

  for (let i = 0; i < segmentLengths.length; i += 1) {
    const segLen = segmentLengths[i]
    if (accumulated + segLen >= targetDist || i === segmentLengths.length - 1) {
      const localT = segLen > 0 ? (targetDist - accumulated) / segLen : 0
      const [aLat, aLng] = latLngs[i]
      const [bLat, bLng] = latLngs[i + 1]
      return [
        aLat + (bLat - aLat) * localT,
        aLng + (bLng - aLng) * localT,
      ]
    }
    accumulated += segLen
  }

  return latLngs[latLngs.length - 1]
}

export function computeRemainingMetrics(routeResult, progress) {
  if (!routeResult) {
    return {
      remainingMeters: 0,
      remainingSeconds: 0,
      activeInstructionIndex: 0,
    }
  }
  const clamped = Math.max(0, Math.min(1, progress))
  const remainingMeters = Math.max(
    0,
    Math.round(routeResult.distance_meters * (1 - clamped) * 10) / 10,
  )
  const remainingSeconds = Math.max(
    0,
    Math.round(routeResult.estimated_time_seconds * (1 - clamped)),
  )
  const count = routeResult.instructions?.length || 1
  const activeInstructionIndex = Math.min(
    count - 1,
    Math.floor(clamped * count),
  )

  return {
    remainingMeters,
    remainingSeconds,
    activeInstructionIndex,
  }
}
