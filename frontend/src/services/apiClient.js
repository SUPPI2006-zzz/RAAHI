const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://127.0.0.1:5000'

const DEFAULT_TIMEOUT_MS = 15000

async function requestJson(
  path,
  { method = 'GET', body, accessToken, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  const hasSignal = Boolean(signal && typeof signal.addEventListener === 'function')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs)
  const onExternalAbort = () => controller.abort(signal?.reason)
  if (hasSignal) {
    if (signal.aborted) {
      clearTimeout(timer)
      controller.abort(signal.reason)
    } else {
      signal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timer)
    if (hasSignal) {
      signal.removeEventListener('abort', onExternalAbort)
    }
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const retryAfterHeader = response.headers?.get?.('Retry-After')
    const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : null
    const baseMessage =
      payload?.error?.message || `Request failed with status ${response.status}`
    const message =
      response.status === 429 && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? `Too many requests. Please wait ${retryAfterSeconds}s and try again.`
        : baseMessage
    const error = new Error(message)
    error.code = payload?.error?.code || (response.status === 429 ? 'RATE_LIMIT_EXCEEDED' : 'API_ERROR')
    error.status = response.status
    error.retryAfter = Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : null
    throw error
  }
  return payload
}

export const apiClient = {
  baseUrl: API_BASE_URL,

  getHealth: (signal) => requestJson('/api/health', { signal }),

  getLocations: ({ category, accessible, available, includeIntersections } = {}, signal) => {
    const params = new URLSearchParams()
    if (category && category !== 'all') params.set('category', category)
    if (accessible !== undefined) params.set('accessible', String(accessible))
    if (available !== undefined) params.set('available', String(available))
    if (includeIntersections) params.set('include_intersections', 'true')
    const qs = params.toString()
    return requestJson(`/api/locations${qs ? `?${qs}` : ''}`, { signal })
  },

  getCategories: (signal) => requestJson('/api/locations/categories', { signal }),

  getLocation: (locationId, signal) =>
    requestJson(`/api/locations/${encodeURIComponent(locationId)}`, { signal }),

  searchLocations: (query, { limit = 15 } = {}, signal) => {
    const params = new URLSearchParams({ q: query || '', limit: String(limit) })
    return requestJson(`/api/search?${params.toString()}`, { signal })
  },

  getGraph: (signal) => requestJson('/api/graph', { signal }),

  calculateShortestRoute: (body, signal) =>
    requestJson('/api/routes/shortest', { method: 'POST', body, signal }),

  calculateAlternativeRoutes: (body, signal) =>
    requestJson('/api/routes/alternatives', { method: 'POST', body, signal }),

  calculateAccessibleRoute: (body, signal) =>
    requestJson('/api/routes/accessible', { method: 'POST', body, signal }),

  recalculateRoute: (body, signal) =>
    requestJson('/api/routes/recalculate', { method: 'POST', body, signal }),

  runAlgorithm: (algorithm, body, signal) =>
    requestJson(`/api/algorithms/${algorithm}`, { method: 'POST', body, signal }),

  compareAlgorithms: (body, signal) =>
    requestJson('/api/algorithms/compare', { method: 'POST', body, signal }),

  // Protected personal endpoints
  getProfile: (accessToken) => requestJson('/api/profile', { accessToken }),
  updateProfile: (accessToken, body) =>
    requestJson('/api/profile', { method: 'PATCH', body, accessToken }),

  getFavourites: (accessToken, { limit = 50, offset = 0 } = {}) =>
    requestJson(`/api/favourites?limit=${limit}&offset=${offset}`, { accessToken }),
  addFavourite: (accessToken, body) =>
    requestJson('/api/favourites', { method: 'POST', body, accessToken }),
  deleteFavourite: (accessToken, id) =>
    requestJson(`/api/favourites/${id}`, { method: 'DELETE', accessToken }),

  getSavedRoutes: (accessToken, { limit = 50, offset = 0 } = {}) =>
    requestJson(`/api/saved-routes?limit=${limit}&offset=${offset}`, { accessToken }),
  saveRoute: (accessToken, body) =>
    requestJson('/api/saved-routes', { method: 'POST', body, accessToken }),
  deleteSavedRoute: (accessToken, id) =>
    requestJson(`/api/saved-routes/${id}`, { method: 'DELETE', accessToken }),

  getHistory: (accessToken, { limit = 50, offset = 0 } = {}) =>
    requestJson(`/api/history?limit=${limit}&offset=${offset}`, { accessToken }),
  addHistory: (accessToken, body) =>
    requestJson('/api/history', { method: 'POST', body, accessToken }),
  deleteHistory: (accessToken, id) =>
    requestJson(`/api/history/${id}`, { method: 'DELETE', accessToken }),

  getPreferences: (accessToken) => requestJson('/api/preferences', { accessToken }),
  updatePreferences: (accessToken, body) =>
    requestJson('/api/preferences', { method: 'PATCH', body, accessToken }),
}
