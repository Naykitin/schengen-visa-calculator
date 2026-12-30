import type { CountryKind, WorldData } from './data'
import { buildShapes, drawMap } from './drawMap'

const [WIDTH, HEIGHT, HEADER, FOOTER] = [1080, 1350, 250, 170]
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

interface MapPicture {
  world: WorldData
  kinds: Record<string, CountryKind>
  title: string
  facts: Array<{ value: string; label: string }>
}

/** Portrait picture of the visited countries. It has no dates and no names from the trips */
export async function mapPicture({ world, kinds, title, facts }: MapPicture): Promise<File> {
  const mapHeight = HEIGHT - HEADER - FOOTER
  const map = document.createElement('canvas')
  map.width = WIDTH
  map.height = mapHeight
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const [mapContext, context] = [map.getContext('2d'), canvas.getContext('2d')]
  if (!mapContext || !context) throw new Error('Canvas is unavailable')

  const include = world.c.filter(([code]) => kinds[code]).map(([, lat, lon]) => ({ lat, lon }))
  drawMap(mapContext, { world, shapes: buildShapes(world), kinds, stops: [], include, zoom: 1, focus: null, width: WIDTH, height: mapHeight, ratio: 1 })

  context.fillStyle = '#04191c'
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.drawImage(map, 0, HEADER)
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string) => {
    context.font = `${weight} ${size}px ${FONT}`
    context.fillStyle = color
    context.fillText(value, x, y)
  }
  text(title, 64, 150, 88, 700, '#eef6f1')
  text('Naymad', 64, 210, 34, 600, '#ff5b3d')
  const step = (WIDTH - 128) / facts.length
  facts.forEach(({ value, label }, i) => {
    text(value, 64 + i * step, HEIGHT - 80, 64, 700, '#eef6f1')
    text(label, 64 + i * step, HEIGHT - 36, 30, 400, '#9dbab8')
  })

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Canvas is unavailable')
  return new File([blob], 'naymad-map.png', { type: 'image/png' })
}
