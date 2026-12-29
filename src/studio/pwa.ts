export function registerPwa(notify: (state: string) => void) {
  let active = true
  const set = (s: string) => {
    if (active) notify(s)
  }
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
    set('unavailable')
    return () => {}
  }
  const receive = (ev: MessageEvent) => {
    if (ev.data?.type === 'RESONANCE_READY') set('ready')
  }
  navigator.serviceWorker.addEventListener('message', receive)
  navigator.serviceWorker
    .register(new URL('./sw.js', document.baseURI), { scope: './', updateViaCache: 'none' })
    .then(async (registration) => {
      if (registration.waiting) set('waiting')
      const watch = () => {
        const next = registration.installing
        next?.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) set('waiting')
          if (next.state === 'redundant') set('unavailable')
        })
      }
      registration.addEventListener('updatefound', watch)
      watch()
      await navigator.serviceWorker.ready
      if (!registration.waiting) set('ready')
    })
    .catch(() => set('unavailable'))
  return () => {
    active = false
    navigator.serviceWorker.removeEventListener('message', receive)
  }
}
