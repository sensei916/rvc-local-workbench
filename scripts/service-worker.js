// Generated with immutable file hashes. A staging cache becomes visible only after
// every same-origin public asset has been verified. Never cache model requests.
const scope = self.registration.scope
const prefix = 'vela.aurora.v3/' + new URL(scope).pathname + '#'
const cacheName = prefix + RELEASE
const assets = new Map(
  ENTRIES.filter((e) => !e.name.startsWith('palettes/')).map((entry) => [
    new URL(entry.name, scope).href,
    entry,
  ]),
)
const pending = new Map()
async function verified(entry) {
  const url = new URL(entry.name, scope).href
  if (pending.has(url)) return pending.get(url)
  const task = (async () => {
    const response = await fetch(url, {
      cache: 'no-store',
      redirect: 'error',
      credentials: 'omit',
      mode: 'same-origin',
    })
    if (!response.ok || response.type === 'opaque') throw Error('Offline asset unavailable')
    const b = await response.clone().arrayBuffer()
    if (b.byteLength !== entry.bytes) throw Error('Offline asset size')
    const s = await crypto.subtle.digest('SHA-256', b)
    if (
      [...new Uint8Array(s)].map((v) => v.toString(16).padStart(2, '0')).join('') !== entry.sha256
    )
      throw Error('Offline asset digest')
    return response
  })()
  pending.set(url, task)
  try {
    return await task
  } finally {
    pending.delete(url)
  }
}
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      const items = [...assets]
      async function store() {
        for (let item; (item = items.shift());) {
          const [url, entry] = item
          const response = await verified(entry)
          await cache.put(url, response.clone())
        }
      }
      try {
        await Promise.all(Array.from({ length: 3 }, store))
      } catch (err) {
        items.length = 0
        await caches.delete(cacheName)
        throw err
      }
      // An existing session keeps using its previous worker until the last tab closes.
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
      for (const client of await self.clients.matchAll({ type: 'window' }))
        client.postMessage({ type: 'AURORA_READY', release: RELEASE })
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('Range')) return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || !url.href.startsWith(scope)) return
  // A fragment can be present on a navigation Request. The bytes never depend on it.
  url.hash = ''
  if (req.mode === 'navigate') {
    url.search = ''
    if (url.href === scope || url.href === scope + 'licenses/') url.pathname += 'index.html'
  }
  const entry = assets.get(url.href)
  if (!entry) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      const hit = await cache.match(url.href)
      if (hit) return hit
      const reply = await verified(entry)
      await cache.put(url.href, reply.clone())
      return reply.clone()
    })(),
  )
})
