import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pause, Play, SkipBack, Volume2 } from 'lucide-react'
import { clamp, mono, type Track } from './engine/dsp'
export type T = (zh: string, en: string) => string
export const time = (s: number) =>
  String(Math.floor(s / 60)).padStart(2, '0') +
  ':' +
  String(Math.floor(s % 60)).padStart(2, '0')
export function Print({ name }: { name: string }) {
  const seed = Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0)
  return (
    <svg
      className="print"
      viewBox="0 0 60 60"
      aria-hidden
      style={{
        color: ['#d7df96', '#edb291', '#85c6c1', '#b0bfe1', '#efa6a2'][
          seed % 5
        ],
      }}
    >
      <rect width="60" height="60" rx="15" fill="currentColor" opacity=".16" />
      {Array.from({ length: 16 }, (_, i) => (
        <ellipse
          key={i}
          cx="30"
          cy="30"
          rx={8 + (seed % 6)}
          ry={18 + (seed % 7)}
          fill="none"
          stroke="currentColor"
          strokeWidth=".96"
          transform={
            'rotate(' +
            (i * (5 + (seed % 10)) + (seed % 180)) +
            ' 30 30) translate(0 ' +
            3 * Math.sin(i / 4) +
            ')'
          }
        />
      ))}
    </svg>
  )
}
export function Tabs({
  labels,
  value,
  set,
  disabled = [],
}: {
  labels: ReactNode[]
  value: number
  set: (i: number) => void
  disabled?: number[]
}) {
  return (
    <div className="tabs">
      <i
        style={{
          width: 100 / labels.length + '%',
          transform: 'translateX(' + value * 100 + '%)',
        }}
      />
      {labels.map((label, i) => (
        <button
          key={i}
          disabled={disabled.includes(i)}
          aria-pressed={value === i}
          onClick={() => set(i)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
export function Slider({
  title,
  min = 0,
  max = 1,
  step = 0.01,
  value,
  set,
  unit = '',
}: {
  title: string
  min?: number
  max?: number
  step?: number
  value: number
  set: (n: number) => void
  unit?: string
}) {
  return (
    <label className="slider">
      <span>{title}</span>
      <output>
        {value.toFixed(step === 1 ? 0 : step === 0.1 ? 1 : 2)}
        {unit}
      </output>
      <input
        type="range"
        aria-label={title}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          backgroundSize: (100 * (value - min)) / (max - min) + '% 100%',
        }}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  )
}
export function Ruler({
  value,
  set,
  t,
}: {
  value: number
  set: (n: number) => void
  t: T
}) {
  const velocity = useRef(0),
    ts = useRef(0),
    prev = useRef(0)
  function locate(e: React.PointerEvent<HTMLDivElement>, release = false) {
    const rect = e.currentTarget.getBoundingClientRect()
    let position = ((e.clientX - rect.left) / rect.width) * 48 - 24
    const gap = e.timeStamp - ts.current
    if (gap > 0 && gap < 90 && !release)
      velocity.current = (position - prev.current) / gap
    if (
      release &&
      gap < 55 &&
      !matchMedia('(prefers-reduced-motion:reduce)').matches
    )
      position += clamp(velocity.current * 28, -2, 2)
    prev.current = position
    ts.current = e.timeStamp
    for (const target of [-12, 0, 12])
      if (Math.abs(target - position) < 0.95) position = target
    set(clamp(Math.round(position), -24, 24))
  }
  return (
    <div
      className="ruler"
      role="slider"
      aria-label={t('变调', 'Pitch')}
      tabIndex={0}
      aria-valuenow={value}
      aria-valuemin={-24}
      aria-valuemax={24}
      onKeyDown={(e) => {
        let v: Record<string, number> = {
          ArrowLeft: value - 1,
          ArrowDown: value - 1,
          ArrowUp: value + 1,
          ArrowRight: value + 1,
          Home: -24,
          End: 24,
        }
        if (e.key in v) {
          e.preventDefault()
          set(clamp(v[e.key], -24, 24))
        }
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        velocity.current = 0
        ts.current = 0
        locate(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) locate(e)
      }}
      onPointerUp={(e) => locate(e, true)}
    >
      {Array.from({ length: 49 }, (_, k) => (
        <i key={k}>
          {k % 6 === 0 && (
            <small>
              {k > 24 ? '+' : ''}
              {k - 24}
            </small>
          )}
        </i>
      ))}
      <b style={{ left: ((value + 24) / 48) * 100 + '%' }} />
    </div>
  )
}
// A small procedural refraction surface. No page captures, no animation loop at rest.
export function Lens({ busy }: { busy: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (
      matchMedia('(prefers-reduced-motion:reduce)').matches ||
      (navigator.hardwareConcurrency || 2) < 4
    )
      return
    const c = ref.current!,
      g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: false })
    if (!g) return
    const p = g.createProgram()!
    for (const [type, source] of [
      [
        g.VERTEX_SHADER,
        '#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}',
      ],
      [
        g.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float; out vec4 color;uniform vec2 pointer;void main(){vec2 uv=gl_FragCoord.xy/vec2(960.,220.); vec2 d=uv-pointer;d.x*=3.; float z=length(d);float lens=exp(-7.*z*z);vec2 st=uv+.17*d*lens;float w=.49+.15*sin(10.*st.x+st.y*2.)+.04*sin(26.*st.x);float line=abs(st.y-w);float beam=(1.-smoothstep(.03,.51,line))*(.5+.5*cos(line*128.));color=vec4(.71,.86,.55,(.32*beam+.18*lens)*abs(uv.x-.5)*2.);}',
      ],
    ] as const) {
      let sh = g.createShader(type)!
      g.shaderSource(sh, source)
      g.compileShader(sh)
      g.attachShader(p, sh)
      g.deleteShader(sh)
    }
    g.linkProgram(p)
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return
    g.useProgram(p)
    const draw = (e?: PointerEvent) => {
      if (busy) return
      const box = c.getBoundingClientRect()
      g.uniform2f(
        g.getUniformLocation(p, 'pointer'),
        e ? (e.clientX - box.left) / box.width : 0.8,
        e ? 1 - (e.clientY - box.top) / box.height : 0.55,
      )
      g.drawArrays(g.TRIANGLES, 0, 3)
    }
    draw()
    const parent = c.parentElement!
    parent.addEventListener('pointermove', draw)
    return () => {
      parent.removeEventListener('pointermove', draw)
      g.deleteProgram(p)
    }
  }, [busy])
  return (
    <canvas ref={ref} width="960" height="220" aria-hidden className="lens" />
  )
}
export function Player({
  tracks,
  t,
  busy,
}: {
  tracks: (Track | undefined)[]
  t: T
  busy: boolean
}) {
  const [selected, select] = useState(0),
    [playing, play] = useState(false),
    [pos, seek] = useState(0)
  const wave = useRef<HTMLCanvasElement>(null),
    fft = useRef<HTMLCanvasElement>(null),
    ctx = useRef<AudioContext | null>(null)
  const elapsed = useRef(0),
    [vol, setVol] = useState(1),
    volume = useRef<GainNode | null>(null)
  useEffect(() => {
    if (volume.current && ctx.current)
      volume.current.gain.setTargetAtTime(vol, ctx.current.currentTime, 0.015)
  }, [vol])
  const track = tracks[selected] ?? tracks[0],
    duration = track ? track.channels[0].length / track.rate : 0
  useEffect(() => {
    select(0)
    play(false)
    elapsed.current = 0
    seek(0)
  }, [tracks[0]])
  useEffect(() => {
    if (tracks[2]) select(2)
  }, [tracks[2]])
  useEffect(
    () => () => {
      ctx.current?.close()
    },
    [],
  )
  useEffect(() => {
    if (!track) return
    let canvas = wave.current!,
      g = canvas.getContext('2d')!,
      x = mono(track)
    g.clearRect(0, 0, 1200, 180)
    g.fillStyle = '#a9c686'
    for (let j = 0; j < 600; j++) {
      let p = 0
      for (
        let i = Math.floor((j * x.length) / 600);
        i < ((j + 1) * x.length) / 600;
        i++
      )
        p = Math.max(p, Math.abs(x[i] ?? 0))
      g.fillRect(j * 2, 89 - p * 88, 1.5, 2 + p * 176)
    }
  }, [track])
  useEffect(() => {
    if (!playing || !track) return
    const ac = (ctx.current ??= new AudioContext())
    ac.resume()
    const b = ac.createBuffer(
      track.channels.length,
      track.channels[0].length,
      track.rate,
    )
    track.channels.forEach((a, k) => b.copyToChannel(a.slice(), k))
    const node = ac.createBufferSource(),
      gain = ac.createGain(),
      meter = ac.createAnalyser()
    node.buffer = b
    node.connect(gain).connect(meter).connect(ac.destination)
    volume.current = gain
    const start = ac.currentTime,
      offset = elapsed.current
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(vol, start + 0.009)
    node.start(start, offset)
    const f = fft.current!.getContext('2d')!,
      bins = new Uint8Array(256)
    meter.fftSize = 512
    let frame = 0
    function tick() {
      const now = offset + ac.currentTime - start
      if (now >= duration) {
        play(false)
        elapsed.current = 0
        seek(0)
        return
      }
      elapsed.current = now
      seek(now)
      if (!busy) {
        meter.getByteFrequencyData(bins)
        f.clearRect(0, 0, 256, 90)
        f.fillStyle = '#a7ca80'
        bins.forEach((v, i) => f.fillRect(i, 90, 1, -v / 3))
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(frame)
      gain.gain.cancelScheduledValues(ac.currentTime)
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.003)
      node.stop(ac.currentTime + 0.015)
      f.clearRect(0, 0, 256, 90)
    }
  }, [playing, track, busy, duration])
  function jump(n: number) {
    elapsed.current = n
    seek(n)
    if (playing) {
      play(false)
      requestAnimationFrame(() => play(true))
    }
  }
  return (
    <div className={'player ' + (track ? 'loaded' : '')}>
      {track && (
        <div className="wave">
          <canvas width="1200" height="180" ref={wave} />
          <canvas width="256" height="90" ref={fft} />
          <span style={{ left: (pos / duration) * 100 + '%' }} />
          <input
            aria-label={t('定位', 'Seek')}
            type="range"
            min={0}
            max={duration}
            step=".001"
            value={pos}
            onChange={(e) => jump(+e.target.value)}
          />
        </div>
      )}
      <div className="transport flex items-center gap-2">
        <button
          title={t('回到起点', 'Rewind')}
          disabled={!track}
          onClick={() => jump(0)}
        >
          <SkipBack />
        </button>
        <button
          className="play"
          title={playing ? t('暂停', 'Pause') : t('播放', 'Play')}
          disabled={!track}
          onClick={() => play(!playing)}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <span>
          {time(pos)} <em>/ {time(duration)}</em>
        </span>
        <Tabs
          labels={[t('原声', 'Dry'), t('伴奏', 'Backing'), t('成品', 'Mix')]}
          value={selected}
          set={select}
          disabled={[0, 1, 2].filter((i) => !tracks[i])}
        />
        <Volume2 className="wide" />
        <input
          className="wide monitor"
          type="range"
          aria-label={t('监听音量', 'Monitor level')}
          value={vol}
          step=".01"
          min="0"
          max="1"
          onChange={(e) => setVol(+e.target.value)}
        />
      </div>
    </div>
  )
}
