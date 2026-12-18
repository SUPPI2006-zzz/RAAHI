export const PANE_Z_INDEX = {
  base: 210,
  blueprint: 220,
  buildings: 350,
  pathways: 400,
  accessibility: 420,
  blocked: 460,
  alternatives: 520,
  route: 580,
  markers: 650,
}

export function getMapPalette(resolvedTheme = 'dark') {
  const isLight = resolvedTheme === 'light'
  return {
    bg: isLight ? '#f6f4ef' : '#070b14',
    campusPerimeter: isLight ? '#9c9484' : '#2d4363',
    campusFill: isLight ? '#efece4' : '#0a111e',
    lawnFill: isLight ? '#d8ede2' : '#0a211a',
    lawnStroke: isLight ? '#0b7a4b' : '#1b6647',
    sportsFill: isLight ? '#dce6f2' : '#0e1d33',
    buildingFill: isLight ? '#ffffff' : '#0d1626',
    buildingStroke: isLight ? '#435266' : '#354f73',
    buildingSelected: isLight ? '#007799' : '#00d9ff',
    pathwayStroke: isLight ? '#9c9484' : '#3e5473',
    pathwayCorridor: isLight ? '#5a6e87' : '#647d9e',
    cyan: isLight ? '#007799' : '#00d9ff',
    cobalt: '#0047ff',
    mint: isLight ? '#0b7a4b' : '#36f5a2',
    orange: isLight ? '#c84214' : '#ff7849',
    steel: isLight ? '#66758a' : '#94a3b8',
    textPrimary: isLight ? '#0b1422' : '#f4f7ff',
    textMuted: isLight ? '#435266' : '#94a3b8',
  }
}
