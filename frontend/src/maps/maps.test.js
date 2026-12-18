import { describe, expect, it } from 'vitest'
import { getBuildingFootprint } from './campusArtwork'
import {
  getPolylineBounds,
  toLatLng,
  toLatLngList,
  toXY,
} from './coordinateTransform'
import { CAMPUS_BOUNDS, MAX_MAP_BOUNDS } from './mapBounds'
import { getEdgeLatLngs, getInstructionSegmentLatLngs } from './routeGeometry'

describe('Coordinate Transformation & Route Geometry', () => {
  it('converts [x, y] local coordinates to Leaflet [lat, lng] = [y, x]', () => {
    expect(toLatLng([90, 220])).toEqual([220, 90])
    expect(toXY([220, 90])).toEqual([90, 220])
    expect(
      toLatLngList([
        [90, 220],
        [180, 220],
      ]),
    ).toEqual([
      [220, 90],
      [220, 180],
    ])
  })

  it('computes polyline bounds and validates campus bounds', () => {
    const bounds = getPolylineBounds([
      [220, 90],
      [310, 380],
    ])
    expect(bounds).toEqual([
      [220, 90],
      [310, 380],
    ])
    expect(CAMPUS_BOUNDS[0][0]).toBeLessThan(CAMPUS_BOUNDS[1][0])
    expect(MAX_MAP_BOUNDS[0][0]).toBeLessThan(CAMPUS_BOUNDS[0][0])
  })

  it('extracts edge and reversed instruction segment coordinates', () => {
    const graphData = {
      nodes: [
        { id: 'a', coordinates: [10, 20] },
        { id: 'b', coordinates: [50, 60] },
      ],
      edges: [
        {
          id: 'e1',
          source: 'a',
          destination: 'b',
          waypoints: [
            [10, 20],
            [30, 35],
            [50, 60],
          ],
        },
      ],
    }

    const nodeMap = new Map(graphData.nodes.map((n) => [n.id, n]))
    expect(getEdgeLatLngs(graphData.edges[0], nodeMap)).toEqual([
      [20, 10],
      [35, 30],
      [60, 50],
    ])

    const rev = getInstructionSegmentLatLngs(
      { edge_id: 'e1', from_location_id: 'b' },
      graphData,
    )
    expect(rev).toEqual([
      [60, 50],
      [35, 30],
      [20, 10],
    ])
  })

  it('generates category-specific building footprints and extruded roofs', () => {
    const academicFp = getBuildingFootprint({
      id: 'cse_dept',
      category: 'academic',
      coordinates: [380, 310],
    })
    expect(academicFp).toHaveLength(6)

    const libFp = getBuildingFootprint({
      id: 'central_library',
      category: 'academic',
      coordinates: [300, 270],
    })
    expect(libFp).toHaveLength(8)
  })
})
