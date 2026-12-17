import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { apiClient } from '../services/apiClient'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { NavigationContext } from './NavigationContextObject'

const LOCAL_HISTORY_KEY = 'raahi_guest_history_v1'

function loadGuestHistory() {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function NavigationProvider({ children }) {
  const { isAuthenticated, accessToken } = useAuth()
  const { preferences } = useTheme()

  const [locations, setLocations] = useState([])
  const [categories, setCategories] = useState([])
  const [graphData, setGraphData] = useState(null)
  const [loadingCampus, setLoadingCampus] = useState(true)
  const [campusError, setCampusError] = useState(null)

  const [sourceId, setSourceId] = useState(preferences.defaultStartLocationId || 'main_gate')
  const [destinationId, setDestinationId] = useState('cse_dept')
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [blockedEdges, setBlockedEdges] = useState([])

  const [routeResult, setRouteResult] = useState(null)
  const [alternatives, setAlternatives] = useState([])
  const [activeRouteIndex, setActiveRouteIndex] = useState(0)
  const [routeLoading, setRouteLoading] = useState(false)
  const [routeError, setRouteError] = useState(null)

  const [guestHistory, setGuestHistory] = useState(loadGuestHistory)
  const routeAbortRef = useRef(null)
  const routeSeqRef = useRef(0)
  const wasAuthenticatedRef = useRef(isAuthenticated)

  const loadCampus = useCallback(async (signal) => {
    setLoadingCampus(true)
    setCampusError(null)
    try {
      const [locRes, catRes, graphRes] = await Promise.all([
        apiClient.getLocations({}, signal),
        apiClient.getCategories(signal),
        apiClient.getGraph(signal),
      ])
      setLocations(locRes?.data?.locations || [])
      setCategories(catRes?.data?.categories || [])
      setGraphData(graphRes?.data || null)
    } catch (err) {
      if (err.name !== 'AbortError') {
        setCampusError(err.message || 'Unable to load campus data.')
      }
    } finally {
      setLoadingCampus(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadCampus(controller.signal)
    return () => controller.abort()
  }, [loadCampus])

  // Clear user-specific cached state immediately on logout
  useEffect(() => {
    if (wasAuthenticatedRef.current && !isAuthenticated) {
      setRouteResult(null)
      setAlternatives([])
      setBlockedEdges([])
      setSelectedLocation(null)
      setRouteError(null)
    }
    wasAuthenticatedRef.current = isAuthenticated
  }, [isAuthenticated])

  const recordHistory = useCallback(
    async (routeData) => {
      if (!routeData || !routeData.path?.length) return
      const entry = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        source_location_id: routeData.source,
        destination_location_id: routeData.destination,
        algorithm: routeData.algorithm || 'Dijkstra',
        accessible_only: Boolean(routeData.accessible_only),
        distance_meters: routeData.distance_meters,
        estimated_time_seconds: routeData.estimated_time_seconds,
        path_node_ids: routeData.path,
        created_at: new Date().toISOString(),
      }

      setGuestHistory((prev) => {
        const next = [entry, ...prev].slice(0, 50)
        try {
          localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })

      if (isAuthenticated && accessToken) {
        try {
          await apiClient.addHistory(accessToken, {
            source_location_id: entry.source_location_id,
            destination_location_id: entry.destination_location_id,
            algorithm: entry.algorithm,
            accessible_only: entry.accessible_only,
            distance_meters: entry.distance_meters,
            estimated_time_seconds: entry.estimated_time_seconds,
            path_node_ids: entry.path_node_ids,
          })
        } catch {
          // Non-fatal if DB isn't connected yet
        }
      }
    },
    [isAuthenticated, accessToken],
  )

  const calculateRoute = useCallback(
    async ({
      source = sourceId,
      destination = destinationId,
      accessibleOnly = preferences.accessibleOnly,
      routeType = preferences.preferredRouteType,
      walkingSpeed = preferences.walkingSpeedMps,
      excludedEdges = blockedEdges,
      withAlternatives = true,
    } = {}) => {
      setRouteLoading(true)
      setRouteError(null)
      if (routeAbortRef.current) {
        routeAbortRef.current.abort()
      }
      const controller = new AbortController()
      routeAbortRef.current = controller
      const seq = ++routeSeqRef.current
      try {
        let res
        if (excludedEdges.length > 0) {
          res = await apiClient.recalculateRoute({
            source,
            destination,
            blocked_edges: excludedEdges,
            accessible_only: accessibleOnly,
            walking_speed: walkingSpeed,
            trace: false,
          }, controller.signal)
        } else if (accessibleOnly || routeType === 'accessible') {
          res = await apiClient.calculateAccessibleRoute({
            source,
            destination,
            walking_speed: walkingSpeed,
            trace: false,
          }, controller.signal)
        } else if (routeType === 'minimum_hops') {
          res = await apiClient.runAlgorithm('bfs', {
            source,
            destination,
            accessible_only: accessibleOnly,
            walking_speed: walkingSpeed,
            trace: false,
          }, controller.signal)
        } else {
          res = await apiClient.calculateShortestRoute({
            source,
            destination,
            accessible_only: accessibleOnly,
            walking_speed: walkingSpeed,
            trace: false,
          }, controller.signal)
        }

        if (seq !== routeSeqRef.current) return null

        if (!res.success) {
          setRouteResult(null)
          setAlternatives([])
          setRouteError(res?.error?.message || 'No route found.')
          return null
        }

        setRouteResult(res.data)
        setActiveRouteIndex(0)

        if (withAlternatives && excludedEdges.length === 0 && routeType !== 'minimum_hops') {
          try {
            const altRes = await apiClient.calculateAlternativeRoutes({
              source,
              destination,
              k: 3,
              accessible_only: accessibleOnly || routeType === 'accessible',
              walking_speed: walkingSpeed,
            }, controller.signal)
            if (seq === routeSeqRef.current) {
              setAlternatives(altRes?.data?.routes || [res.data])
            }
          } catch {
            if (seq === routeSeqRef.current) {
              setAlternatives([res.data])
            }
          }
        } else {
          setAlternatives([res.data])
        }

        await recordHistory(res.data)
        return res.data
      } catch (err) {
        if (err.name === 'AbortError' || seq !== routeSeqRef.current) {
          return null
        }
        setRouteResult(null)
        setAlternatives([])
        setRouteError(err.message || 'Route calculation failed.')
        return null
      } finally {
        if (seq === routeSeqRef.current) {
          setRouteLoading(false)
        }
      }
    },
    [
      sourceId,
      destinationId,
      preferences.accessibleOnly,
      preferences.preferredRouteType,
      preferences.walkingSpeedMps,
      blockedEdges,
      recordHistory,
    ],
  )

  const clearRoute = useCallback(() => {
    setRouteResult(null)
    setAlternatives([])
    setRouteError(null)
    setActiveRouteIndex(0)
  }, [])

  const swapEndpoints = useCallback(() => {
    setSourceId(destinationId)
    setDestinationId(sourceId)
  }, [sourceId, destinationId])

  const value = useMemo(
    () => ({
      locations,
      categories,
      graphData,
      loadingCampus,
      campusError,
      reloadCampus: loadCampus,
      sourceId,
      setSourceId,
      destinationId,
      setDestinationId,
      selectedLocation,
      setSelectedLocation,
      blockedEdges,
      setBlockedEdges,
      routeResult,
      alternatives,
      activeRouteIndex,
      setActiveRouteIndex,
      routeLoading,
      routeError,
      calculateRoute,
      clearRoute,
      swapEndpoints,
      guestHistory,
      setGuestHistory,
    }),
    [
      locations,
      categories,
      graphData,
      loadingCampus,
      campusError,
      loadCampus,
      sourceId,
      destinationId,
      selectedLocation,
      blockedEdges,
      routeResult,
      alternatives,
      activeRouteIndex,
      routeLoading,
      routeError,
      calculateRoute,
      clearRoute,
      swapEndpoints,
      guestHistory,
    ],
  )

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  )
}
