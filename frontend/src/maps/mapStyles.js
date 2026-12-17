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
    bg: isLight ? '#edf2f8' : '#080d16',
    campusPerimeter: isLight ? '#8fa3bd' : '#2f4666',
    campusFill: isLight ? '#f4f7fb' : '#0c1420',
    lawnFill: isLight ? '#d8efe4' : '#0d221c',
    lawnStroke: isLight ? '#0c7a53' : '#1f5e48',
    sportsFill: isLight ? '#dce8f5' : '#102033',
    buildingFill: isLight ? '#ffffff' : '#111b29',
    buildingStroke: isLight ? '#3f526b' : '#354e6e',
    buildingSelected: isLight ? '#007799' : '#00e5ff',
    pathwayStroke: isLight ? '#8fa3bd' : '#435a78',
    pathwayCorridor: isLight ? '#5a6e87' : '#647d9e',
    cyan: isLight ? '#007799' : '#00e5ff',
    mint: isLight ? '#0c7a53' : '#35e6a6',
    orange: isLight ? '#c83714' : '#ff5c35',
    steel: isLight ? '#5a6e87' : '#8294ab',
    textPrimary: isLight ? '#0b1422' : '#f0f5fa',
    textMuted: isLight ? '#3f526b' : '#8294ab',
  }
}
