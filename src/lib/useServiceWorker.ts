import { useEffect, useState } from 'react'

const HOUR = 3600000
const FIRST_INSTALL_DELAY = 8000

/** Pages come from the network first, so after opening the app only the worker itself is outdated */
async function isPageCurrent(): Promise<boolean> {
  const script = document.querySelector<HTMLScriptElement>('script[type="module"][src]')
  const html = await (await fetch('/', { cache: 'no-store' })).text()
  return Boolean(script && html.includes(script.getAttribute('src')!))
}

export function useServiceWorker() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let registration: ServiceWorkerRegistration | undefined
    let checkedAt = Date.now()

    const handleWaiting = async (worker: ServiceWorker) => {
      // Let the new worker in quietly when there is nothing new to show
      if (await isPageCurrent().catch(() => false)) worker.postMessage({ type: 'SKIP_WAITING' })
      else setWaiting(worker)
    }

    const register = () => navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        registration = reg
        if (reg.waiting && navigator.serviceWorker.controller) handleWaiting(reg.waiting)
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) handleWaiting(worker)
          })
        })
      })
      .catch((err) => console.warn('Service worker registration failed:', err))
    // The first registration downloads the whole app for offline use, so it lets the page and the map go first
    const timer = setTimeout(register, navigator.serviceWorker.controller ? 0 : FIRST_INSTALL_DELAY)

    // An app on the home screen may stay open for weeks
    const handleVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - checkedAt < HOUR) return
      checkedAt = Date.now()
      registration?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', handleVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisible)
    }
  }, [])

  /** The page reloads only here, when the user asks for it */
  const reloadApp = () => {
    const reload = () => window.location.reload()
    if (waiting?.state !== 'installed') return reload()
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
    waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  return { hasUpdate: Boolean(waiting), reloadApp }
}
