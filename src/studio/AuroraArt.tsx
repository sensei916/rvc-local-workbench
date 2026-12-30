import { useLayoutEffect, useRef } from 'react'

// Two intersecting curtains. Paint a full-resolution frame at layout time,
// then move only the compositor layer while the workspace is idle.
export function AuroraArt() {
  const surface = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const target = surface.current!,
      ctx = target.getContext('2d')
    if (!ctx) return
    let width = 0,
      height = 0,
      raf = 0
    const draw = () => {
      const w = target.clientWidth,
        h = target.clientHeight
      if (!w || !h || (w === width && h === height)) return
      width = w
      height = h
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      target.width = Math.ceil(w * dpr)
      target.height = Math.ceil(h * dpr)
      ctx.scale(dpr, dpr)
      let seed = 30719
      const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      for (let s = 0; s < Math.floor(w * 0.21); s++) {
        const x = rnd() * w,
          y = rnd() * h
        ctx.fillStyle = 'rgba(210,255,253,' + (0.12 + rnd() * 0.56) + ')'
        ctx.beginPath()
        ctx.arc(x, y, 0.19 + rnd() * 0.84, 0, Math.PI * 2)
        ctx.fill()
      }
      const ethereal = ctx.createLinearGradient(0, 0, w, 0)
      ethereal.addColorStop(0, '#3485fa')
      ethereal.addColorStop(0.36, '#3e81fa')
      ethereal.addColorStop(0.55, '#65bbff')
      ethereal.addColorStop(0.69, '#49f2d6')
      ethereal.addColorStop(0.85, '#74ffb6')
      ethereal.addColorStop(1, '#48c3ff')
      const violet = ctx.createLinearGradient(0, 0, w, 0)
      violet.addColorStop(0, '#3248c3')
      violet.addColorStop(0.45, '#6875f5')
      violet.addColorStop(0.7, '#627aff')
      violet.addColorStop(0.85, '#9f80fc')
      violet.addColorStop(1, '#d86dd5')
      ctx.globalCompositeOperation = 'lighter'
      for (const a of [1, 0]) {
        const knots = 100
        ctx.strokeStyle = a ? violet : ethereal
        for (let r = 0; r <= knots; r++) {
          const t = r / knots
          ctx.globalAlpha = (a ? 0.065 : 0.077) + 0.19 * Math.pow(1 - t, 6)
          ctx.lineWidth = r === 0 ? 1.65 : r % 12 === 0 ? 0.98 : 0.67
          ctx.beginPath()
          const y = (v: number) => v * h
          if (a) {
            ctx.moveTo(0, y(0.7 + 0.1 * t))
            ctx.bezierCurveTo(
              w * 0.35,
              y(0.27 + 0.5 * t),
              w * 0.4,
              y(1.22 - 0.05 * t),
              w * 0.6,
              y(0.66 + 0.25 * t),
            )
            ctx.bezierCurveTo(
              w * 0.78,
              y(0.09 - 0.1 * t),
              w * 0.87,
              y(0.95 - 0.33 * t),
              w,
              y(0.52 - 0.14 * t),
            )
          } else {
            ctx.moveTo(0, y(0.27 + 0.4 * t))
            ctx.bezierCurveTo(
              w * 0.22,
              y(0.74 + 0.3 * t),
              w * 0.4,
              y(0.15 - 0.26 * t),
              w * 0.58,
              y(0.49 + 0.19 * t),
            )
            ctx.bezierCurveTo(
              w * 0.74,
              y(0.86 + 0.18 * t),
              w * 0.75,
              y(-0.03 - 0.14 * t),
              w * 0.87,
              y(0.27 + 0.12 * t),
            )
            ctx.bezierCurveTo(
              w * 0.92,
              y(0.4 + 0.19 * t),
              w * 0.97,
              y(0.31 - 0.35 * t),
              w * 1.01,
              y(0.18 - 0.33 * t),
            )
          }
          ctx.stroke()
        }
      }
      // Luminous, tapered strands follow the ribbon, not fabricated signal levels.
      const wide = w > 530
      for (let j = 0; j < (wide ? 312 : 158); j++) {
        const x = j / (wide ? 312 : 158),
          position = 0.49 + 0.23 * Math.sin((x - 0.52) * 11) - 0.12 * Math.sin((x - 0.49) * 17)
        const amount = 0.13 + 0.57 * Math.sin(2.5 + x * 10) ** 2
        ctx.globalAlpha = 0.03 + 0.045 * rnd()
        const glow = ctx.createLinearGradient(0, h * position, 0, h * (position - amount))
        glow.addColorStop(0, '#95fce1')
        glow.addColorStop(0.14, '#67edcb')
        glow.addColorStop(1, '#132f5600')
        ctx.strokeStyle = glow
        ctx.lineWidth = 0.45 + rnd() * 1.55
        ctx.beginPath()
        ctx.moveTo(x * w, h * position)
        ctx.lineTo(x * w + h * 0.12, h * (position - amount))
        ctx.stroke()
      }
    }
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(draw)
    })
    resize.observe(target)
    draw()
    return () => {
      resize.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])
  return <canvas className="aurora-art" aria-hidden ref={surface} />
}
