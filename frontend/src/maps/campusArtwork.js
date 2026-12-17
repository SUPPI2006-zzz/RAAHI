/**
 * Separate decorative demonstration campus geometry (never used for routing calculations).
 * Coordinates use [x, y] in local meters, transformed identically via toLatLngList().
 */

export const CAMPUS_PERIMETER = [
  [25, 45],
  [585, 45],
  [585, 425],
  [25, 425],
]

export const DECORATIVE_ZONES = [
  {
    id: 'zone_garden',
    label: 'Botanical Courtyard',
    type: 'lawn',
    polygon: [
      [225, 175],
      [295, 175],
      [295, 240],
      [225, 240],
    ],
  },
  {
    id: 'zone_sports_field',
    label: 'Athletics Field',
    type: 'sports',
    polygon: [
      [515, 200],
      [580, 200],
      [580, 285],
      [515, 285],
    ],
  },
  {
    id: 'zone_basketball',
    label: 'Basketball Court',
    type: 'court',
    polygon: [
      [512, 145],
      [552, 145],
      [552, 188],
      [512, 188],
    ],
  },
  {
    id: 'zone_parking',
    label: 'Parking Bays',
    type: 'parking',
    polygon: [
      [82, 102],
      [140, 102],
      [140, 152],
      [82, 152],
    ],
  },
]

/**
 * Generate a clean rectangular architectural footprint around a building center [x, y].
 */
export function getBuildingFootprint(loc) {
  const [x, y] = loc.coordinates
  const sizeByCategory = {
    academic: [28, 18],
    administration: [26, 18],
    events: [28, 20],
    dining: [24, 16],
    residential: [26, 18],
    laboratory: [24, 16],
    sports: [22, 14],
    recreation: [22, 16],
    parking: [22, 14],
    entrance: [16, 10],
    transit: [16, 10],
  }
  const [hw, hh] = sizeByCategory[loc.category] || [18, 14]
  return [
    [x - hw, y - hh],
    [x + hw, y - hh],
    [x + hw, y + hh],
    [x - hw, y + hh],
  ]
}
