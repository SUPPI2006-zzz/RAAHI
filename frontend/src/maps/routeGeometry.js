import { toLatLngList } from './coordinateTransform'

/**
 * Extract ordered LatLng coordinates for a specific edge from graphData.
 */
export function getEdgeLatLngs(edge, nodeMap) {
  if (!edge) return []
  if (Array.isArray(edge.waypoints) && edge.waypoints.length >= 2) {
    return toLatLngList(edge.waypoints)
  }
  const src = nodeMap?.get(edge.source)
  const dst = nodeMap?.get(edge.destination)
  if (!src || !dst) return []
  return toLatLngList([src.coordinates, dst.coordinates])
}

/**
 * Extract LatLng segment for a single instruction step.
 */
export function getInstructionSegmentLatLngs(instruction, graphData) {
  if (!instruction?.edge_id || !graphData?.edges) return []
  const edge = graphData.edges.find((e) => e.id === instruction.edge_id)
  if (!edge) return []
  const nodeMap = new Map((graphData.nodes || []).map((n) => [n.id, n]))
  const pts = getEdgeLatLngs(edge, nodeMap)
  if (
    instruction.from_location_id &&
    instruction.from_location_id === edge.destination
  ) {
    return [...pts].reverse()
  }
  return pts
}

export function getMidpointLatLng(latLngs) {
  if (!Array.isArray(latLngs) || latLngs.length === 0) return null
  return latLngs[Math.floor(latLngs.length / 2)]
}
