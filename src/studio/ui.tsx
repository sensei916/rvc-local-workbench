import {
  createContext,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useContext,
  type ReactNode,
  type ButtonHTMLAttributes,
  type CSSProperties,
} from 'react'
import { X, AudioLines, Headphones, Activity, Music2, Mic, Layers3, Waves } from 'lucide-react'
import { useT, clock } from '../i18n'
import type { Voice } from '../contracts/engine'
import { Layer } from '../components/glass'
import type { Source, Project } from '../timeline/model'
import type { Summary, Peaks } from '../engine/analysis/contour'
import { analyzeSource, viewPeaks } from '../workers/studio'
import { clamp } from '../engine/dsp'
export const labels = {
  quick: ['快速翻唱', 'Quick cover'],
  studio: ['专业 Studio', 'Studio'],
  duet: ['合唱', 'Duet'],
  speech: ['语音', 'Speech'],
  models: ['模型库', 'Models'],
  projects: ['项目库', 'Projects'],
} as const
export type Page = keyof typeof labels
export type Edit = (fn: (p: Project) => void, group?: string) => void
export type Translate = (zh: string, en: string) => string
export function Mark() {
  return <img className="brand-mark" src="./vela.svg" alt="" width={42} height={42} />
}
export function Icon({
  title,
  children,
  kind = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { title: string; kind?: string }) {
  return (
    <button
      {...props}
      title={title}
      aria-label={title}
      className={'icon ' + kind + ' ' + (props.className ?? '')}
    >
      {children}
    </button>
  )
}
export function Action({
  children,
  className = '',
  backdrop,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { backdrop?: string }) {
  return (
    <button {...props} className={'action ' + className} data-glass-host="">
      <Layer still clear backdrop={backdrop} />
      <span>{children}</span>
    </button>
  )
}
export const DialogStatus = createContext<ReactNode>(null)
export function Dialog({
  title,
  children,
  close,
  large = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  large?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    t = useT(),
    titleId = useId(),
    status = useContext(DialogStatus)
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={'v-dialog ' + (large ? 'wide' : '')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close()
        }
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        <Icon title={t('关闭', 'Close')} onClick={close}>
          <X />
        </Icon>
      </div>
      <section className="dialog-body">{children}</section>
      {status}
    </dialog>
  )
}
export function Slider({
  'data-command': command,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  set,
  disabled = false,
}: {
  'data-command'?: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  set: (v: number) => void
  disabled?: boolean
}) {
  const digits = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0
  return (
    <label className="slider">
      <span>
        {label}
        <output>
          {value.toFixed(digits)}
          {unit}
        </output>
      </span>
      <input
        data-command={command}
        type="range"
        aria-label={label}
        disabled={disabled}
        style={{ '--pct': ((value - min) / (max - min)) * 100 + '%' } as CSSProperties}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  )
}
export function NumberBox({
  'data-command': command,
  label,
  value,
  min,
  max,
  step = 0.01,
  set,
}: {
  'data-command'?: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  set: (v: number) => void
}) {
  const [draft, edit] = useState<string>()
  const shown = Number(value.toFixed(4))
  return (
    <label className="number-box">
      {label}
      <input
        data-command={command}
        aria-label={label}
        value={draft ?? shown}
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        onChange={(e) => edit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        onBlur={() => {
          if (draft && Number.isFinite(+draft)) set(clamp(+draft, min, max))
          edit(undefined)
        }}
      />
    </label>
  )
}
export function Toggle({
  'data-command': command,
  on,
  set,
  children,
}: {
  'data-command'?: string
  on: boolean
  set: (v: boolean) => void
  children: ReactNode
}) {
  return (
    <button
      data-command={command}
      type="button"
      className="switch-line"
      role="switch"
      aria-checked={on}
      onClick={() => set(!on)}
    >
      {children}
      <i>
        <b />
      </i>
    </button>
  )
}
export function nameOf(v: Voice, en: boolean) {
  return en ? v.en : v.zh
}
export function statusOf(v: Voice, t: Translate) {
  const s = v.status
  if (v.group === 'Aurora')
    return s?.verified
      ? t('已安装 · 试算通过', 'Installed · Tested')
      : s?.reason === 'resume'
        ? t('可继续安装', 'Resume install')
        : t('可安装 · 合成音色', 'Install · Synthetic')
  if (s?.verified) return t('已推理', 'Ran locally')
  if (s?.installed) return t('已安装 · 待验证', 'Installed · Untested')
  if (s?.downloadable) return t('可预检', 'Preflight')
  if (s?.missing) return t('待授权 · 曾缺分块', 'Rights pending · Missing parts')
  if (v.cached) return t('待确认许可', 'Confirm rights')
  if (v.group === 'local') return t('缺基础模型', 'Base files needed')
  return t('待确认 · 可检查下载', 'Confirm rights · Check download')
}
export function VoiceDot({ v, large = false }: { v?: Voice; large?: boolean }) {
  const n = [...(v?.id ?? '')].reduce((a, c) => (a * 29 + c.charCodeAt(0)) % 701, 13)
  const h = v ? (n % 290) + 12 : 222
  const Glyph = v ? [Waves, AudioLines, Activity, Music2, Mic, Headphones][n % 6] : Layers3
  return (
    <span className={'voice-dot ' + (large ? 'big' : '')} style={{ '--h': h } as CSSProperties}>
      <Glyph />
    </span>
  )
}
export function Ribbon({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!,
      ctx = c.getContext('2d')!
    const draw = () => {
      const box = c.getBoundingClientRect(),
        dpr = Math.min(2, devicePixelRatio || 1)
      const w = box.width,
        h = box.height
      if (!w || !h) return
      c.width = Math.ceil(w * dpr)
      c.height = Math.ceil(h * dpr)
      ctx.scale(dpr, dpr)
      const grad = ctx.createLinearGradient(0, 0, w, 0)
      ;[
        [0, '#10b9ca'],
        [0.19, '#27badb'],
        [0.4, '#386aec'],
        [0.55, '#6343f1'],
        [0.75, '#aa5ff0'],
        [0.94, '#f484ad'],
        [1, '#f19bae'],
      ].forEach(([x, color]) => grad.addColorStop(+x, String(color)))
      ctx.strokeStyle = grad
      for (let j = 0; j < 84; j++) {
        const u = j / 83
        ctx.globalAlpha = 0.12 + 0.27 * Math.sin(Math.PI * u) ** 2
        ctx.lineWidth = 0.68 + 0.58 * Math.sin(Math.PI * u)
        ctx.beginPath()
        for (let k = 0; k <= 350; k++) {
          const x = k / 350,
            phase = u * 2.9,
            env = 0.24 + 0.76 * Math.sin(Math.PI * x) ** 0.65
          const y =
            0.49 +
            env *
              (0.235 * Math.sin(x * 11.7 + phase - 1.5) +
                0.115 * Math.cos(x * 23.5 - phase * 0.8 - 1.8) +
                0.09 * Math.cos(x * 6.5 + phase) +
                0.18 * (u - 0.5))
          if (!k) ctx.moveTo(0, h * (0.5 + 0.87 * (y - 0.5)))
          else ctx.lineTo(w * x, h * (0.5 + 0.87 * (y - 0.5)))
        }
        ctx.stroke()
      }
    }
    const resize = new ResizeObserver(draw)
    resize.observe(c)
    draw()
    return () => resize.disconnect()
  }, [])
  return <canvas ref={ref} className={'ribbon ' + (compact ? 'small' : '')} aria-hidden />
}
export const secondsText = (s: number) =>
  clock(Math.max(0, s)) + '.' + String(Math.floor(s * 10) % 10)
export const sr = (rate: number) => Number((rate / 1000).toFixed(3)) + ' kHz'
export function Wave({
  summary,
  source,
  from = 0,
  until = source.length,
  start = 0,
  end = 1,
  dense = false,
  color,
}: {
  summary?: Summary
  source: Source
  from?: number
  until?: number
  start?: number
  end?: number
  dense?: boolean
  color?: string
}) {
  const [appearance, redraw] = useState(0)
  useLayoutEffect(() => {
    if (color !== 'currentColor') return
    const node = canvas.current!.closest('.lane')!
    const watch = new MutationObserver(() => redraw((i) => i + 1))
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    if (node) watch.observe(node, { attributes: true, attributeFilter: ['style'] })
    return () => watch.disconnect()
  }, [color])
  const canvas = useRef<HTMLCanvasElement>(null),
    [box, resize] = useState({ w: 0, h: 0 })
  const [detail, useDetail] = useState<Peaks>()
  const a = Math.max(0, from + Math.floor((until - from) * start)),
    b = Math.min(source.length, from + Math.ceil((until - from) * end))
  useLayoutEffect(() => {
    const node = canvas.current!
    const observer = new ResizeObserver(([e]) =>
      resize({ w: Math.ceil(e.contentRect.width), h: Math.ceil(e.contentRect.height) }),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    useDetail(undefined)
    if (!box.w || !summary || (b - a) / box.w >= summary.peaks.span || !dense || b <= a) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      viewPeaks(source, a, b, Math.max(1, Math.floor((b - a) / box.w)), {
        signal: controller.signal,
      })
        .then(useDetail)
        .catch(() => {})
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [summary, source.id, a, b, box.w, dense])
  useLayoutEffect(() => {
    const c = canvas.current!,
      { w, h } = box
    if (!w || !h) return
    const d = Math.min(2, devicePixelRatio),
      ctx = c.getContext('2d')!
    c.width = w * d
    c.height = h * d
    ctx.scale(d, d)
    const peaks =
      detail ?? summary?.levels?.findLast((z) => z.span <= (b - a) / w) ?? summary?.peaks
    if (!peaks) return
    const gradient = ctx.createLinearGradient(0, 0, w, 0)
    gradient.addColorStop(0, '#08967f')
    gradient.addColorStop(0.48, '#007eb0')
    gradient.addColorStop(1, '#756eda')
    ctx.fillStyle = color === 'currentColor' ? getComputedStyle(c).color : (color ?? gradient)
    const step = dense ? 1 : 3,
      amp = (0.44 * h) / Math.max(0.001, summary?.report.peak ?? 1)
    for (let x = 0; x < w; x += step) {
      const i = Math.max(0, Math.floor((a - peaks.offset + ((b - a) * x) / w) / peaks.span))
      const j = Math.min(
        peaks.min.length,
        Math.ceil((a - peaks.offset + ((b - a) * (x + step)) / w) / peaks.span),
      )
      let min = 0,
        max = 0
      for (let k = i; k < j; k++) {
        min = Math.min(min, peaks.min[k])
        max = Math.max(max, peaks.max[k])
      }
      ctx.fillRect(x, h * 0.5 - max * amp, dense ? 1.1 : 2, Math.max(1, (max - min) * amp))
    }
  }, [summary, detail, box, a, b, dense, color, appearance])
  return <canvas className="wave" ref={canvas} aria-hidden />
}
export function sortedVoices(list: Voice[], favorites: string[]) {
  const score = (v: Voice) =>
    (v.status?.installed
      ? 120
      : v.status?.downloadable
        ? 80
        : v.group === 'local'
          ? 70
          : v.cached
            ? 55
            : 0) +
    (favorites.includes(v.id) ? 32 : 0) +
    (v.status?.verified ? 20 : v.status?.history ? 5 : 0)
  return list.slice().sort((a, b) => score(b) - score(a))
}
export function safeName(s: string) {
  return (
    s
      .normalize('NFKC')
      .replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-')
      .slice(0, 72)
      .trim() || 'Vela'
  )
}
export function download(file: Blob, name: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(file)
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export function shortName(s: string) {
  return s.replace(/\.(wav|mp3|mp4|flac|ogg|opus|m4a|webm|aac)$/i, '')
}
export function useSummary(
  s: Source | undefined,
  cache: Record<string, Summary>,
  store: (key: string, summary: Summary) => void,
) {
  useEffect(() => {
    if (!s || cache[s.id]) return
    const ac = new AbortController()
    analyzeSource(s, { signal: ac.signal })
      .then((x) => store(s.id, x))
      .catch(() => {})
    return () => ac.abort()
  }, [s?.id])
  return s ? cache[s.id] : undefined
}
