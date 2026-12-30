import React, { useEffect, useMemo, useRef } from 'react'
import { listenPinch } from './pinch'
import type { CountryKind, Stop, WorldData } from './data'

interface FlatMapProps {
  world: WorldData
  kinds: Record<string, CountryKind>
  stops: Stop[]
  zoom: number
  focus: { lat: number; lon: number } | null
  label: string
  onSelect: (code: string | null) => void
  onMove: (zoomFactor: number, centre: { lat: number; lon: number }) => void
}

const FILL: Record<CountryKind, string> = { visited: '#ff5b3d', planned: '#8fd8f5', home: '#eef6f1', current: '#5cdf8c' }
const mercator = (lat: number) =>
  (Math.log(Math.tan(Math.PI / 4 + (Math.max(-75, Math.min(83, lat)) * Math.PI) / 360)) * 180) / Math.PI

/** Lightweight replacement for the globe: one canvas, redrawn only when something changes */
export const FlatMap: React.FC<FlatMapProps> = ({ world, kinds, stops, zoom, focus, label, onSelect, onMove }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef({ scale: 1, x: 0, y: 0 })

  const shapes = useMemo(() => {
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
  }, [world])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const draw = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const ratio = Math.min(devicePixelRatio, 2)
      canvas.width = width * ratio
      canvas.height = height * ratio

      // Show Europe, widened to include every stop of the route
      const lons = [-11, 32, ...stops.map((s) => s.lon)]
      const lats = [35, 61, ...stops.map((s) => s.lat)]
      const [west, east] = [Math.min(...lons), Math.max(...lons)]
      const [top, bottom] = [-mercator(Math.max(...lats)), -mercator(Math.min(...lats))]
      const scale = Math.min(width / (east - west + 8), height / (bottom - top + 8)) * zoom
      const centreX = focus ? focus.lon : (west + east) / 2
      const centreY = focus ? -mercator(focus.lat) : (top + bottom) / 2
      const view = { scale: scale * ratio, x: (width / 2 - centreX * scale) * ratio, y: (height / 2 - centreY * scale) * ratio }
      viewRef.current = view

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
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [shapes, world, kinds, stops, zoom, focus])

  // Moves the map centre by screen pixels
  const moveBy = (factor: number, dx: number, dy: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const { scale, x, y } = viewRef.current
    const ratio = canvas.width / canvas.clientWidth
    const lon = ((canvas.clientWidth / 2 - dx) * ratio - x) / scale
    const north = -((canvas.clientHeight / 2 - dy) * ratio - y) / scale
    const lat = (Math.atan(Math.exp((north * Math.PI) / 180)) * 360) / Math.PI - 90
    onMove(factor, { lat: Math.max(-60, Math.min(78, lat)), lon: Math.max(-180, Math.min(190, lon)) })
  }
  const moveRef = useRef(moveBy)
  moveRef.current = moveBy
  const pinching = useRef(false)
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null)
  useEffect(() => {
    if (!canvasRef.current) return
    return listenPinch(
      canvasRef.current,
      ({ scale, dx, dy }) => moveRef.current(scale, dx, dy),
      (active) => {
        pinching.current = active
        if (active) drag.current = { x: 0, y: 0, moved: 99 } // not a tap
      }
    )
  }, [])

  const handlePointerMove = (e: React.PointerEvent) => {
    const from = drag.current
    if (!from || pinching.current || !e.buttons) return
    const dx = e.clientX - from.x
    const dy = e.pointerType === 'touch' ? 0 : e.clientY - from.y
    drag.current = { x: e.clientX, y: e.clientY, moved: from.moved + Math.abs(dx) + Math.abs(dy) }
    if (drag.current.moved > 5) moveBy(1, dx, dy)
  }

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (drag.current && drag.current.moved > 5) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const box = canvas.getBoundingClientRect()
    const { scale, x, y } = viewRef.current
    const ratio = canvas.width / box.width
    const px = ((e.clientX - box.left) * ratio - x) / scale
    const py = ((e.clientY - box.top) * ratio - y) / scale
    context.setTransform(1, 0, 0, 1, 0, 0)
    const index = shapes.findIndex((path) => context.isPointInPath(path, px, py, 'evenodd'))
    onSelect(index < 0 ? null : world.c[index][0])
  }

  return <canvas ref={canvasRef} onClick={handleClick} onPointerDown={(e) => !pinching.current && (drag.current = { x: e.clientX, y: e.clientY, moved: 0 })} onPointerMove={handlePointerMove} role="img" aria-label={label} className="touch-pan-y absolute inset-y-0 left-0 w-full h-full rounded-3xl xl:left-11 xl:w-[calc(100%-5.5rem)]" />
}
