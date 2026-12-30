import type { CountryKind, Stop, WorldData } from './data'

export const FILL: Record<CountryKind, string> = { visited: '#ff5b3d', planned: '#8fd8f5', home: '#eef6f1', current: '#5cdf8c' }
const mercator = (lat: number) =>
  (Math.log(Math.tan(Math.PI / 4 + (Math.max(-75, Math.min(83, lat)) * Math.PI) / 360)) * 180) / Math.PI

/** Country outlines in map units, in the order of `world.c` */
export function buildShapes(world: WorldData): Path2D[] {
  const paths = world.c.map(() => new Path2D())
  for (const [country, points] of world.lines) {
    const path = paths[country]
    let shift = 0 // keeps outlines that cross the 180th meridian (Russia, Fiji) in one piece
    for (let i = 0; i < points.length; i += 2) {
      if (i && Math.abs(points[i] - points[i - 2]) > 18000) shift += points[i] < 0 ? 360 : -360
      const x = points[i] / 100 + shift
      const y = -mercator(points[i + 1] / 100)
      if (i) path.lineTo(x, y)
      else path.moveTo(x, y)
    }
    path.closePath()
  }
  return paths
}

interface MapDrawing {
  world: WorldData
  shapes: Path2D[]
  kinds: Record<string, CountryKind>
  stops: Stop[]
  /** Points that must be visible besides Europe and the stops */
  include?: Array<{ lat: number; lon: number }>
  zoom: number
  focus: { lat: number; lon: number } | null
  width: number
  height: number
  ratio: number
}

/** Draws the flat map and returns how map units turn into canvas pixels */
export function drawMap(
  context: CanvasRenderingContext2D,
  { world, shapes, kinds, stops, include = [], zoom, focus, width, height, ratio }: MapDrawing
): { scale: number; x: number; y: number } {
  // Show Europe, widened to include every stop of the route
  const points = [...stops, ...include]
  const lons = [-11, 32, ...points.map((p) => p.lon)]
  const lats = [35, 61, ...points.map((p) => p.lat)]
  const [west, east] = [Math.min(...lons), Math.max(...lons)]
  const [top, bottom] = [-mercator(Math.max(...lats)), -mercator(Math.min(...lats))]
  const scale = Math.min(width / (east - west + 8), height / (bottom - top + 8)) * zoom
  const centreX = focus ? focus.lon : (west + east) / 2
  const centreY = focus ? -mercator(focus.lat) : (top + bottom) / 2
  const view = { scale: scale * ratio, x: (width / 2 - centreX * scale) * ratio, y: (height / 2 - centreY * scale) * ratio }

  context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y)
  context.lineWidth = 0.8 / scale
  shapes.forEach((path, i) => {
    const kind = kinds[world.c[i][0]]
    context.fillStyle = kind ? FILL[kind] : '#1d4a4f'
    context.strokeStyle = '#04191c'
    context.fill(path, 'evenodd')
    context.stroke(path)
  })

  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  const at = (stop: Stop): [number, number] => [
    (stop.lon * view.scale + view.x) / ratio,
    (-mercator(stop.lat) * view.scale + view.y) / ratio,
  ]
  context.lineWidth = 2
  stops.slice(1).forEach((to, i) => {
    if (to.start) return
    const [x1, y1] = at(stops[i])
    const [x2, y2] = at(to)
    context.beginPath()
    context.moveTo(x1, y1)
    context.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.25, x2, y2)
    context.setLineDash(to.planned ? [6, 5] : [])
    context.strokeStyle = '#ffffff'
    context.stroke()
  })
  context.setLineDash([])
  stops.forEach((stop) => {
    const [x, y] = at(stop)
    context.beginPath()
    context.arc(x, y, 4.5, 0, Math.PI * 2)
    context.fillStyle = stop.planned ? '#8fd8f5' : '#ffffff'
    context.strokeStyle = '#04191c'
    context.fill()
    context.stroke()
  })
  return view
}
