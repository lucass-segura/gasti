/**
 * Service worker de Gasti — offline-ready.
 *  - Navegación: network-first, fallback al shell cacheado.
 *  - Assets mismo origen: stale-while-revalidate.
 *  - Cross-origin (DolarApi): network-first con fallback a cache.
 * Cachea lo que se visita: una sola carga online deja todo disponible offline.
 */
const CACHE = 'gasti-v1'
const APP_SHELL = '/'

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(caches.open(CACHE).then((c) => c.add(APP_SHELL).catch(() => {})))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const OFFLINE_RESPONSE = () =>
  new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain' } })

async function putInCache(req, res) {
  if (res && res.ok) {
    const clone = res.clone()
    const cache = await caches.open(CACHE)
    await cache.put(req, clone)
  }
}

async function handleNavigate(req) {
  try {
    const res = await fetch(req)
    await putInCache(APP_SHELL, res)
    return res
  } catch {
    return (await caches.match(APP_SHELL)) || (await caches.match(req)) || OFFLINE_RESPONSE()
  }
}

async function staleWhileRevalidate(req) {
  const cached = await caches.match(req)
  const network = fetch(req)
    .then(async (res) => {
      await putInCache(req, res)
      return res
    })
    .catch(() => null)
  return cached || (await network) || OFFLINE_RESPONSE()
}

async function networkFirst(req) {
  try {
    const res = await fetch(req)
    await putInCache(req, res)
    return res
  } catch {
    return (await caches.match(req)) || OFFLINE_RESPONSE()
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  if (req.mode === 'navigate') {
    event.respondWith(handleNavigate(req))
  } else if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(req))
  } else {
    event.respondWith(networkFirst(req))
  }
})
