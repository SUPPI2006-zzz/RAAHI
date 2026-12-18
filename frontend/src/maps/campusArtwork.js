/**
 * Separate decorative architectural campus atlas geometry (never used for routing).
 * Coordinates use [x, y] in local meters, transformed identically via toLatLngList().
 */

export const CAMPUS_PERIMETER = [
  [22, 42],
  [588, 42],
  [588, 428],
  [22, 428],
]

export const DECORATIVE_ZONES = [
  {
    id: 'zone_quad',
    label: 'Central Academic Lawn',
    type: 'lawn',
    polygon: [
      [215, 170],
      [305, 170],
      [305, 245],
      [215, 245],
    ],
  },
  {
    id: 'zone_sports_field',
    label: 'Athletics Track & Field',
    type: 'sports',
    polygon: [
      [512, 198],
      [582, 198],
      [582, 286],
      [512, 286],
    ],
  },
  {
    id: 'zone_basketball',
    label: 'Basketball Court',
    type: 'court',
    polygon: [
      [510, 144],
      [554, 144],
      [554, 190],
      [510, 190],
    ],
  },
  {
    id: 'zone_parking',
    label: 'Campus Parking Zone',
    type: 'parking',
    polygon: [
      [78, 98],
      [144, 98],
      [144, 156],
      [78, 156],
    ],
  },
]

export const DECORATIVE_TREES = [
  [228, 185], [242, 232], [285, 185], [292, 228],
  [160, 250], [160, 190], [325, 170], [470, 260],
  [75, 260], [75, 180], [465, 375], [535, 385],
]

export const PARKING_LANES = [
  [[88, 108], [88, 146]],
  [[104, 108], [104, 146]],
  [[120, 108], [120, 146]],
  [[134, 108], [134, 146]],
]

export const TIER_1_LABELS = new Set([
  'main_gate',
  'admin_block',
  'central_library',
  'cse_dept',
  'cafeteria',
  'auditorium',
  'sports_ground',
  'boys_hostel',
  'girls_hostel',
])

export function getBuildingFootprint(loc) {
  const [x, y] = loc.coordinates
  if (loc.id === 'central_library') {
    // Octagonal library pavilion
    return [
      [x - 16, y - 22],
      [x + 16, y - 22],
      [x + 24, y - 10],
      [x + 24, y + 10],
      [x + 16, y + 22],
      [x - 16, y + 22],
      [x - 24, y + 10],
      [x - 24, y - 10],
    ]
  }
  if (loc.category === 'events') {
    // Fan/trapezoid auditorium silhouette
    return [
      [x - 24, y - 16],
      [x + 24, y - 16],
      [x + 30, y + 16],
      [x - 30, y + 16],
    ]
  }
  if (loc.category === 'residential') {
    // U-shaped hostel wing
    return [
      [x - 26, y - 18],
      [x + 26, y - 18],
      [x + 26, y + 18],
      [x + 12, y + 18],
      [x + 12, y - 4],
      [x - 12, y - 4],
      [x - 12, y + 18],
      [x - 26, y + 18],
    ]
  }
  if (loc.category === 'academic' || loc.category === 'laboratory') {
    // L-shaped academic wing
    return [
      [x - 26, y - 16],
      [x + 26, y - 16],
      [x + 26, y + 4],
      [x + 4, y + 4],
      [x + 4, y + 18],
      [x - 26, y + 18],
    ]
  }

  const sizeByCategory = {
    administration: [26, 17],
    dining: [23, 15],
    sports: [22, 14],
    recreation: [22, 15],
    parking: [20, 14],
    entrance: [15, 9],
    transit: [14, 9],
    health: [18, 14],
    services: [18, 13],
  }
  const [hw, hh] = sizeByCategory[loc.category] || [18, 14]
  return [
    [x - hw, y - hh],
    [x + hw, y - hh],
    [x + hw, y + hh],
    [x - hw, y + hh],
  ]
}

export function getExtrudedRoof(footprint, dx = 3.5, dy = 4.5) {
  return footprint.map(([x, y]) => [x + dx, y + dy])
}
