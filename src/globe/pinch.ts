export interface PinchMove {
  scale: number // relative to the previous move
  dx: number
  dy: number
}

/**
 * Two-finger zoom and pan, plus trackpad pinch on desktops. One finger is left alone, so the page still
 * scrolls. Touch events are used because iOS cancels pointer events once it takes over a gesture.
 */
export function listenPinch(
  element: HTMLElement,
  onMove: (move: PinchMove) => void,
  onActive: (active: boolean) => void
): () => void {
  const controller = new AbortController()
  const options = { passive: false, signal: controller.signal }
  let last: { distance: number; x: number; y: number } | null = null

  const measure = ([a, b]: TouchList) => ({
    distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
  })
  const start = (e: TouchEvent) => {
    if (e.touches.length !== 2) return
    e.preventDefault()
    last = measure(e.touches)
    onActive(true)
  }
  const move = (e: TouchEvent) => {
    if (!last || e.touches.length < 2) return
    e.preventDefault()
    const next = measure(e.touches)
    onMove({ scale: next.distance / last.distance, dx: next.x - last.x, dy: next.y - last.y })
    last = next
  }
  const end = (e: TouchEvent) => {
    if (!last || e.touches.length >= 2) return
    last = null
    onActive(false)
  }
  element.addEventListener('touchstart', start, options)
  element.addEventListener('touchmove', move, options)
  element.addEventListener('touchend', end, options)
  element.addEventListener('touchcancel', end, options)
  // Safari would otherwise zoom the whole page
  element.addEventListener('gesturestart', (e) => e.preventDefault(), options)
  // Browsers report a trackpad pinch as a wheel event with ctrlKey
  element.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      onMove({ scale: Math.exp(-e.deltaY * 0.01), dx: 0, dy: 0 })
    },
    options
  )
  return () => controller.abort()
}
