export type OfflineState =
  'loading' | 'ready' | 'waiting' | 'unavailable' | 'previous' | 'unsupported'
export function registerPwa(notify: (state: OfflineState) => void, check = false) {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
    notify('unsupported')
    return () => {}
  }
  const sw = navigator.serviceWorker,
    stop = new AbortController()
  const options = { signal: stop.signal }
  let deadline: number | undefined
  let registration: ServiceWorkerRegistration | undefined
  const set = (status: OfflineState) => {
    if (stop.signal.aborted) return
    clearTimeout(deadline)
    notify(status)
    if (status === 'loading') deadline = window.setTimeout(failed, 90000)
  }
  function failed() {
    set(sw.controller && registration?.active ? 'previous' : 'unavailable')
  }
  const seen = new WeakSet<ServiceWorker>()
  function watch() {
    const r = registration
    if (!r || stop.signal.aborted) return
    if (r.waiting) {
      set('waiting')
      return
    }
    const next = r.installing
    if (!next) {
      if (r.active) set('ready')
      else failed()
      return
    }
    if (seen.has(next)) return
    seen.add(next)
    set('loading')
    const state = () => {
      if (next.state === 'installed' && sw.controller) set('waiting')
      if (next.state === 'activated') set('ready')
      if (next.state === 'redundant') failed()
    }
    next.addEventListener('statechange', state, options)
    state()
  }
  set('loading')
  sw.addEventListener(
    'message',
    (ev) => {
      if (ev.data?.type === 'AURORA_READY' && ev.source === sw.controller) set('ready')
    },
    options,
  )
  sw.register(new URL('./sw.js', document.baseURI), { scope: './', updateViaCache: 'none' })
    .then(async (r) => {
      registration = r
      if (stop.signal.aborted) return
      r.addEventListener('updatefound', watch, options)
      if (check && r.active && !r.waiting && !r.installing) await r.update()
      watch()
    })
    .catch(failed)
  return () => {
    stop.abort()
    clearTimeout(deadline)
  }
}
