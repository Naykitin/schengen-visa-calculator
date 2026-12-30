import React, { useEffect, useMemo, useRef } from 'react'
import { listenPinch } from './pinch'
import type { CountryKind, Stop, WorldData } from './data'
import { buildShapes, drawMap } from './drawMap'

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

/** Lightweight replacement for the globe: one canvas, redrawn only when something changes */
export const FlatMap: React.FC<FlatMapProps> = ({ world, kinds, stops, zoom, focus, label, onSelect, onMove }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef({ scale: 1, x: 0, y: 0 })

  const shapes = useMemo(() => buildShapes(world), [world])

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

      viewRef.current = drawMap(context, { world, shapes, kinds, stops, zoom, focus, width, height, ratio })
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
