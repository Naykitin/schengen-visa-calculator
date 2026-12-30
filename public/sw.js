// Naymad service worker: the whole app works offline after the first visit.
// The build fills in the list of files and the version (see vite.config.ts).

const VERSION = '__VERSION__'
const CACHE_NAME = `naymad-${VERSION}`
const FILES = ['/', '/manifest.json', '/favicon.svg' /* __FILES__ */]

self.addEventListener('install', (event) => {
  // The new version waits until the page lets it in, so an open form is never interrupted
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES)))
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

async function put(request, response) {
  if (response.status !== 200) return
  const copy = response.clone()
  const cache = await caches.open(CACHE_NAME)
  await cache.put(request, copy)
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // Sync must always see the current cloud data, never a cached answer
  if (url.pathname.startsWith('/api/')) return

  // Pages: network first. Only the main page is kept, without its address, which may hold a pairing key
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (url.pathname === '/') event.waitUntil(put('/', response))
          return response
        })
        .catch(async () => (await caches.match('/')) ?? Response.error())
    )
    return
  }

  // Built files never change under the same name; the rest is refreshed in the background
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached && url.pathname.startsWith('/assets/')) return cached
      const fresh = fetch(request).then((response) => {
        event.waitUntil(put(request, response))
        return response
      })
      if (!cached) return fresh
      event.waitUntil(fresh.catch(() => {}))
      return cached
    })
  )
})
