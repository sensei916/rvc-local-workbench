import { createContext, useContext, useRef, useLayoutEffect, useState, type RefObject } from 'react'
import { clamp } from '../engine/dsp'
import { useT } from '../i18n'
import { secondsText } from './ui'

export type PlayClock = {
  read: () => number
  onFrame: (listen: (seconds: number) => void) => () => void
  channels: () => readonly AnalyserNode[]
}
export const AudioClock = createContext<PlayClock | null>(null)

function useFrame(paint: (n: number) => void) {
  const feed = useContext(AudioClock)!
  const current = useRef(paint)
  useLayoutEffect(() => {
    current.current = paint
    paint(feed.read())
  })
  useLayoutEffect(() => feed.onFrame((t) => current.current(t)), [feed])
}
export function usePlayTime() {
  const feed = useContext(AudioClock)!
  const [now, update] = useState(feed.read)
  useLayoutEffect(() => feed.onFrame((t) => update(t)), [feed])
  return now
}
// Only these small listeners advance with the audio hardware. No project tree
// renders, signal analysis, or canvas waveform recomputations per audio frame.
export function Elapsed() {
  const ref = useRef<HTMLSpanElement>(null)
  useFrame((time) => {
    const el = ref.current,
      label = secondsText(time)
    if (el && label !== el.textContent) el.textContent = label
  })
  return <span ref={ref}>00:00.0</span>
}
export function Seek({ total, seek }: { total: number; seek: (v: number) => void }) {
  const t = useT()
  const ref = useRef<HTMLInputElement>(null)
  const held = useRef(false)
  useFrame((time) => {
    const e = ref.current
    if (!e || held.current) return
    e.value = String(clamp(time, 0, total))
    e.style.setProperty('--pct', (total > 0 ? 100 * clamp(time / total) : 0) + '%')
  })
  const release = () => {
    held.current = false
  }
  return (
    <input
      aria-label={t('播放位置', 'Position')}
      type="range"
      min="0"
      max={total || 1}
      step="0.001"
      disabled={!total}
      ref={ref}
      defaultValue={0}
      onPointerDown={() => {
        held.current = true
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onBlur={release}
      onChange={(ev) => {
        const x = +ev.target.value
        ev.target.style.setProperty('--pct', (total ? (100 * x) / total : 0) + '%')
        seek(x)
      }}
    />
  )
}
export function WaveCursor({ length }: { length: number }) {
  const needle = useRef<HTMLDivElement>(null)
  useFrame((time) => {
    if (needle.current) needle.current.style.left = (length ? 100 * clamp(time / length) : 0) + '%'
  })
  return <div ref={needle} className="wave-cursor" />
}
export function Playhead({
  region,
  zoom,
  width,
}: {
  region: RefObject<HTMLDivElement | null>
  zoom: number
  width: number
}) {
  const needle = useRef<HTMLDivElement>(null)
  const prior = useRef(-1)
  useFrame((time) => {
    const el = region.current
    if (!el || !needle.current) return
    const x = Math.max(1, time * zoom)
    needle.current.style.transform = 'translate3d(' + x + 'px,0,0)'
    if (time !== prior.current && (x > el.scrollLeft + width - 6 || x < el.scrollLeft))
      el.scrollLeft = Math.max(0, x - width * 0.23)
    prior.current = time
  })
  return (
    <div className="playhead" style={{ left: 0 }} ref={needle}>
      <i />
    </div>
  )
}
export function LiveMeter({ playing }: { playing: boolean }) {
  const feed = useContext(AudioClock)!
  const canvas = useRef<HTMLCanvasElement>(null)
  const t = useT()
  useLayoutEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext('2d')
    if (!ctx) return
    const bands = feed.channels()
    const scratch = new Float32Array(2048)
    const color = ctx.createLinearGradient(0, 0, c.width, 0)
    color.addColorStop(0, '#2599b0')
    color.addColorStop(0.73, '#0fc89c')
    color.addColorStop(0.93, '#ffb045')
    color.addColorStop(1, '#ff505a')
    let last = 0
    const paint = () => {
      const now = performance.now()
      if (playing && now - last < 35) return
      last = now
      ctx.clearRect(0, 0, c.width, c.height)
      const peaks = []
      for (let i = 0; i < 2; i++) {
        const source = bands[i]
        let amp = 0
        if (playing && source) {
          source.getFloatTimeDomainData(scratch)
          for (let k = 0; k < source.fftSize; k++) amp = Math.max(amp, Math.abs(scratch[k]))
        }
        const db = amp > 0 ? 20 * Math.log10(amp) : -Infinity
        peaks.push(Number.isFinite(db) ? db.toFixed(1) : '−∞')
        const count = Math.floor(22 * clamp(1 + db / 48))
        for (let k = 0; k < 22; k++) {
          ctx.fillStyle = k < count ? color : 'rgba(120,147,167,.27)'
          ctx.fillRect(8 * k, 4 + i * 22, 6, 15)
        }
      }
      c.title = 'L ' + peaks[0] + ' · R ' + peaks[1] + ' dBFS'
    }
    paint()
    if (playing) return feed.onFrame(paint)
  }, [playing, feed])
  return (
    <span className="live-meter">
      <span aria-hidden>
        L<br />R
      </span>
      <canvas
        width="176"
        height="44"
        role="img"
        ref={canvas}
        aria-label={t(
          '监听输出电平，左右声道，范围 −48 至 0 dBFS',
          'Monitor output peaks, left and right channels, −48 to 0 dBFS',
        )}
      />
    </span>
  )
}
