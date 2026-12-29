import { useState, useEffect, useRef, useMemo } from 'react'
import { Play, Pause, SkipBack, Volume2, VolumeX } from 'lucide-react'
import { clock, useT } from '../../i18n'
import { Glass } from '../glass'
import { MotionValue } from '../studio/motion'
export function useTransport() {
  const ac = useRef<AudioContext | null>(null),
    src = useRef<AudioBufferSourceNode | null>(null),
    start = useRef(0),
    offset = useRef(0),
    frame = useRef(0)
  const gain = useRef<GainNode | null>(null),
    analyser = useRef<AnalyserNode | null>(null)
  const [volume, level] = useState(0.85),
    [playing, mark] = useState(false),
    [time, read] = useState(0)
  function stop(at = 0) {
    cancelAnimationFrame(frame.current)
    if (src.current) {
      src.current.onended = null
      src.current.stop()
      src.current.disconnect()
      src.current = null
    }
    mark(false)
    offset.current = at
    read(at)
  }
  function play(b: AudioBuffer, at = offset.current) {
    stop()
    const c = (ac.current ??= new AudioContext())
    void c.resume()
    if (!gain.current) {
      gain.current = c.createGain()
      analyser.current = c.createAnalyser()
      analyser.current.fftSize = 128
      gain.current.connect(analyser.current).connect(c.destination)
    }
    gain.current.gain.value = volume
    const node = c.createBufferSource()
    node.buffer = b
    node.connect(gain.current)
    node.onended = () => stop()
    src.current = node
    const from = at >= b.duration ? 0 : at
    start.current = c.currentTime - from
    node.start(0, from)
    mark(true)
    const tick = () => {
      offset.current = Math.max(0, c.currentTime - start.current)
      read(Math.floor(offset.current * 25) / 25)
      frame.current = requestAnimationFrame(tick)
    }
    tick()
  }
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      void ac.current?.close()
    },
    [],
  )
  return {
    volume,
    setVolume: (v: number) => {
      level(v)
      if (gain.current) gain.current.gain.value = v
    },
    analyser,
    play,
    playing,
    time,
    stop,
    seek: (b: AudioBuffer, n: number) => (playing ? play(b, n) : stop(n)),
  }
}
export function cut(b: AudioBuffer, from: number, to: number) {
  const n = Math.round((to - from) * b.sampleRate),
    out = new AudioBuffer({
      numberOfChannels: b.numberOfChannels,
      sampleRate: b.sampleRate,
      length: n,
    })
  for (let k = 0; k < b.numberOfChannels; k++) {
    const start = Math.round(from * b.sampleRate)
    out.getChannelData(k).set(b.getChannelData(k).subarray(start, start + n))
  }
  return out
}
export function bars(b: AudioBuffer | undefined, count: number) {
  const x = b?.getChannelData(0)
  if (!x) return new Float32Array(count)
  return Float32Array.from({ length: count }, (_, i) => {
    const a = Math.floor((i * x.length) / count),
      end = Math.floor(((i + 1) * x.length) / count)
    let v = 0
    for (let j = a; j < end; j += Math.max(1, Math.floor((end - a) / 500)))
      v = Math.max(v, Math.abs(x[j]))
    return Math.min(1, Math.sqrt(v) * 1.6)
  })
}
export function Signal({
  audio,
  p,
  range,
  setRange,
  busy,
}: {
  audio?: AudioBuffer
  p: ReturnType<typeof useTransport>
  range?: number
  setRange: (x: number) => void
  busy: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    t = useT(),
    duration = audio?.duration ?? 0
  const levels = useMemo(() => bars(audio, 300), [audio])
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext('2d')!
    function draw() {
      const w = el.clientWidth * 2,
        h = el.clientHeight * 2
      if (!w || !h) return
      el.width = w
      el.height = h
      const count = Math.floor(w / 8),
        spec = new Uint8Array(64)
      if (p.playing && !busy) p.analyser.current?.getByteFrequencyData(spec)
      const colors = getComputedStyle(el)
      for (let i = 0; i < count; i++) {
        const f = i / count,
          time = f * duration
        const a = levels[Math.floor(f * 300)]
        const height = Math.max(4, a * h * 0.8)
        c.fillStyle = colors.getPropertyValue(time < p.time ? '--a' : '--wave')
        c.fillRect(i * 8, (h - height) / 2, 4, height)
        if (spec[i % 64]) {
          c.fillStyle = colors.getPropertyValue('--a')
          c.fillRect(i * 8, h - 2 - spec[i % 64] * 0.055, 4, 2)
        }
      }
      if (range !== undefined && duration > 10) {
        c.fillStyle = '#5bb8fc32'
        c.fillRect((range / duration) * w, 0, (10 / duration) * w, h)
        c.strokeStyle = '#70bfff'
        c.lineWidth = 3
        c.strokeRect((range / duration) * w, 1, (10 / duration) * w, h - 2)
      }
    }
    draw()
    const obs = new ResizeObserver(draw)
    obs.observe(el)
    return () => obs.disconnect()
  }, [p.time, levels, busy, range, duration, p.playing])
  return (
    <div className="transport">
      <Glass
        className="listen"
        disabled={!audio}
        onClick={() => audio && (p.playing ? p.stop(p.time) : p.play(audio))}
        aria-label={p.playing ? t('暂停', 'Pause') : t('播放', 'Play')}
      >
        <MotionValue value={p.playing} className="motionIcon" decorative>
          {p.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </MotionValue>
      </Glass>
      <button
        className="restart"
        disabled={!audio}
        aria-label={t('回到开头', 'Restart')}
        onClick={() => audio && p.seek(audio, 0)}
      >
        <SkipBack />
      </button>
      <div className="scope">
        <canvas ref={canvas} />
        <input
          aria-label={
            range === undefined
              ? t('播放位置', 'Position')
              : t('试听起点', 'Preview start')
          }
          type="range"
          min={0}
          step={0.01}
          max={range === undefined ? duration : Math.max(0, duration - 10)}
          value={range ?? Math.min(duration, p.time)}
          disabled={!audio}
          onChange={(e) =>
            range !== undefined
              ? setRange(+e.target.value)
              : audio && p.seek(audio, +e.target.value)
          }
        />
      </div>
      <small>
        {clock(range ?? p.time)} / {clock(duration)}
      </small>
      <button
        title={t('静音', 'Mute')}
        onClick={() => p.setVolume(p.volume ? 0 : 0.85)}
      >
        <MotionValue value={!!p.volume} className="motionIcon" decorative>{p.volume ? <Volume2 /> : <VolumeX />}</MotionValue>
      </button>
    </div>
  )
}
export function shareCard(audio: AudioBuffer, name: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 720
  const c = canvas.getContext('2d')!,
    v = bars(audio, 120)
  function draw(time: number) {
    c.fillStyle = '#0f1b33'
    c.fillRect(0, 0, 1280, 720)
    c.fillStyle = '#08183188'
    c.fillRect(0, 0, 1280, 720)
    c.fillStyle = 'white'
    c.font = 'bold 36px system-ui'
    c.fillText('Vela', 88, 100)
    c.font = 'bold 64px system-ui'
    c.fillText(name, 88, 278, 1090)
    for (let i = 0; i < v.length; i++) {
      const h = 6 + v[i] * 155 * (1 + 0.15 * Math.sin(i * 0.2 + time * 5))
      c.fillStyle = i / 120 < time / audio.duration ? '#91d4ff' : '#ffffffaa'
      c.fillRect(90 + i * 9, 452 - h / 2, 5, h)
    }
    c.fillStyle = 'white'
    c.font = '32px monospace'
    c.fillText(clock(time) + ' / ' + clock(audio.duration), 88, 620)
  }
  draw(0)
  return { canvas, draw }
}
