import { useEffect, useRef } from 'react'
// The idle traces are an oscillator, not a recording. Audio playback modulates their amplitude.
export function Swell({
  analyser,
  playing,
  still,
}: {
  analyser: React.RefObject<AnalyserNode | null>
  playing: boolean
  still: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext('2d')!
    let frame = 0,
      prev = 0
    const freq = new Uint8Array(64)
    function draw(ms: number) {
      if (!still && playing) frame = requestAnimationFrame(draw)
      if (ms && ms - prev < 32) return
      prev = ms
      const r = el.getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio)
      const w = r.width,
        h = r.height
      if (!w || !h) return
      el.width = w * d
      el.height = h * d
      c.scale(d, d)
      if (playing) analyser.current?.getByteFrequencyData(freq)
      const live = playing ? freq.reduce((a, v) => a + v, 0) / (255 * 64) : 0
      for (let side = 0; side < 2; side++) {
        c.save()
        if (side) {
          c.translate(w, 0)
          c.scale(-1, 1)
        }
        const grad = c.createLinearGradient(0, 0, w * 0.46, 0)
        grad.addColorStop(0, 'rgba(29,100,255,.48)')
        grad.addColorStop(0.36, 'rgba(21,132,255,.43)')
        grad.addColorStop(0.66, 'rgba(0,174,231,.18)')
        grad.addColorStop(1, 'rgba(50,173,242,0)')
        c.lineWidth = 0.95
        c.strokeStyle = grad
        for (let j = 0; j < 34; j++) {
          const t = j / 33
          c.beginPath()
          for (let i = 0; i <= 155; i++) {
            const x = i / 155
            const y =
              h *
              (0.53 +
                (1 + live) *
                  (0.32 - 0.22 * x) *
                  Math.sin(x * 8 + side * 2.75 + t * 2.3 + ms * 0.0014) *
                  Math.cos(2.2 * x + t * 1.2) +
                0.07 * Math.sin(x * 14 + side * 1.5 - t * 3 + ms * 0.001))
            c.lineTo(x * w * 0.46, y)
          }
          c.stroke()
        }
        c.restore()
      }
    }
    draw(0)
    const obs = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      draw(0)
    })
    obs.observe(el)
    return () => {
      obs.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [playing, still, analyser])
  return <canvas className="swell" aria-hidden ref={ref} />
}
