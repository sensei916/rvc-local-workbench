import {
  createContext,
  useContext,
  useRef,
  useLayoutEffect,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { GlassLayer, GlassStyles, type GlassOptics } from '../liquid-glass/glass-layer'
import { GlassLens } from '../liquid-glass/glass-lens'
import { GlassActionButton } from '../liquid-glass/glass-action-button'
import {
  GlassSlideToConfirm as UpstreamConfirm,
  type GlassSlideToConfirmProps,
} from '../liquid-glass/glass-slide-to-confirm'
import { X } from 'lucide-react'
import { useT } from '../../i18n'
export { GlassStyles, GlassActionButton }

// Keep the command ID at our boundary and the upstream distribution unchanged.
export function GlassSlideToConfirm({
  'data-command': command,
  ...props
}: GlassSlideToConfirmProps & { 'data-command'?: string }) {
  return (
    <div style={{ display: 'contents' }} data-command={command}>
      <UpstreamConfirm {...props} />
    </div>
  )
}
export const Power = createContext(true)

// Keep depth at the bevel, not across the face. Reflection is the shader's
// broad darkening pass; mirror is the directional backdrop reflection.
const POLISHED: GlassOptics = {
  bevel: 0.58,
  inner: 0.09,
  reflection: 0.055,
  caustic: 0.14,
  rim: 0.82,
  rimWidth: 0.78,
  fresnel: 0.92,
  shadow: 0.12,
  shadowSoftness: 0.55,
  shadowOffset: 0.35,
}
const CLEAR: GlassOptics = {
  ...POLISHED,
  clearBlur: 0,
  clearBlurEdge: 0.25,
  bendMode: 'bezel',
  bendDepth: 0.26,
  refraction: 0.96,
  dispersion: 0.035,
  saturation: 1.06,
  rimShine: 0.35,
  mirror: 0.73,
  borderColor: '#2d6597',
  borderAlpha: 0.23,
  borderWidth: 0.85,
  dark: { tint: 0.11, tintColor: '#1f3654', borderColor: '#c8e4ff', borderAlpha: 0.32 },
}
const CAPSULE: GlassOptics = {
  ...CLEAR,
  shadow: 0,
  bendDepth: 0.2,
  rim: 0.62,
  borderAlpha: 0.13,
  dark: { ...CLEAR.dark, tint: 0.25, borderAlpha: 0.24 },
}
export function Layer({
  clear = false,
  still = false,
  backdrop,
}: {
  clear?: boolean
  still?: boolean
  backdrop?: string
}) {
  const active = useContext(Power)
  return active ? (
    <GlassLayer
      material={clear ? 'clear' : 'tinted'}
      tint={clear ? 0.16 : undefined}
      blur={0}
      optics={clear ? CLEAR : POLISHED}
      backdrop={backdrop}
      swell={!still}
      pull={!still}
    />
  ) : null
}
export function Glass({
  clear,
  backdrop,
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { clear?: boolean; backdrop?: string }) {
  return (
    <button {...props} data-glass-host="" className={'press ' + className}>
      <Layer clear={clear} backdrop={backdrop} />
      <span>{children}</span>
    </button>
  )
}
export function Tabs<T extends string>({
  'data-command':command,
  items,
  value,
  onChange,
  label,
  kind = '',
}: {
  'data-command'?:string
  items: readonly (readonly [T, ReactNode])[]
  value: T
  onChange: (id: T) => void
  label: string
  kind?: string
}) {
  const enabled = useContext(Power)
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={'tabs ' + kind}
      data-glass-host=""
    >
      {enabled && <GlassLens value={value} orientation="horizontal" />}
      {items.map(([key, name], i) => (
        <button data-command={command}
          key={key}
          role="radio"
          aria-checked={value === key}
          tabIndex={key === value ? 0 : -1}
          onKeyDown={(e) => {
            const k = e.key
            if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(k)) return
            e.preventDefault()
            const j =
              k === 'Home'
                ? 0
                : k === 'End'
                  ? items.length - 1
                  : (i + (k === 'ArrowLeft' ? -1 : 1) + items.length) %
                    items.length
            onChange(items[j][0])
            e.currentTarget.parentElement?.querySelectorAll('button')[j].focus()
          }}
          onClick={() => onChange(key)}
        >
          {key === value && <span data-glass-highlight="" className="lens" />}
          <span className="option">{name}</span>
        </button>
      ))}
    </div>
  )
}
export function Toggle({
  'data-command':command,
  label,
  on,
  change,
}: {
  'data-command'?:string
  label: string
  on: boolean
  change: () => void
}) {
  return (
    <button data-command={command} role="switch" aria-checked={on} className="toggle" onClick={change}>
      <span className="rail">
        <i data-glass-host="">
          <Layer still />
        </i>
      </span>
      {label}
    </button>
  )
}
export function Slider({
  'data-command':command,
  name,
  v,
  min = 0,
  max = 1,
  step = 0.01,
  set,
  unit = '',
}: {
  'data-command'?:string
  name: string
  v: number
  min?: number
  max?: number
  step?: number
  set: (n: number) => void
  unit?: string
}) {
  const pct = ((v - min) / (max - min)) * 100 + '%'
  return (
    <label className="slider">
      <span>
        {name}
        <output>
          {v.toFixed(step >= 1 ? 0 : 2)}
          {unit}
        </output>
      </span>
      <span className="slot">
        <i style={{ width: pct }} />
        <b data-glass-host="" style={{ left: pct }}>
          <Layer still />
          <em>
            {v.toFixed(step >= 1 ? 0 : 2)}
            {unit}
          </em>
        </b>
        <input data-command={command}
          aria-label={name}
          type="range"
          value={v}
          min={min}
          max={max}
          step={step}
          onChange={(e) => set(+e.target.value)}
        />
      </span>
    </label>
  )
}
export function Sheet({ view, title, close, children }: {
  view?: string
  title?: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null), t = useT()
  const previous = useRef<{ view: string; title?: string; children: ReactNode }>(null)
  const opener = useRef<HTMLElement | null>(null)
  const lastView = useRef<string | undefined>(undefined)
  const [present, keep] = useState(false)
  const active = view ? { view, title, children } : present ? previous.current : null
  useLayoutEffect(() => { if (view) previous.current = { view, title, children } })
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (view) {
      if (!dialog.open) {
        opener.current = document.activeElement as HTMLElement | null
        dialog.showModal()
        keep(true)
      } else if (lastView.current !== view && lastView.current) {
        dialog.querySelector<HTMLElement>('[data-sheet-close]')?.focus({ preventScroll: true })
        dialog.scrollTop = 0
      }
      lastView.current = view
      return
    }

    if (!dialog.open) return
    const end = () => {
      if (!dialog.open) return
      dialog.close()
      keep(false)
      lastView.current = undefined
      const source = opener.current
      if (source?.isConnected && !source.matches(':disabled')) source.focus({ preventScroll: true })
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { end(); return }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => { if (reduced.matches) end() }
    const onEnd = (event: AnimationEvent) => {
      if (event.target === dialog && event.animationName === 'vela-sheet-hide') end()
    }
    // Finish on the real exit frame. Keep a fallback for stylesheets blocked by
    // the browser and return immediately if the user turns reduced motion on.
    const timer = window.setTimeout(end, 440)
    dialog.addEventListener('animationend', onEnd)
    reduced.addEventListener('change', stop)
    return () => {
      window.clearTimeout(timer)
      dialog.removeEventListener('animationend', onEnd)
      reduced.removeEventListener('change', stop)
    }
  }, [view])

  if (!active) return null
  return (
    <dialog
      ref={ref}
      className="studioSheet"
      aria-label={active.title}
      data-closing={!view || undefined}
      onCancel={(e) => { e.preventDefault(); if (view) close() }}
      onClick={(e) => { if (view && e.target === e.currentTarget) close() }}
    >
      <div className="sheet" inert={!view}>
        <div className="sheetHead">
          <h2>{active.title}</h2>
          <Glass data-sheet-close="" aria-label={t('关闭', 'Close')} onClick={close}>
            <X />
          </Glass>
        </div>
        <div key={active.view} className="sheetBody">{active.children}</div>
      </div>
    </dialog>
  )
}
export function Capsule({ children }: { children: ReactNode }) {
  const active = useContext(Power)
  return (
    <div className="capsule" data-glass-host="">
      {active && (
        <GlassLayer material="clear" tint={0.28} blur={0} optics={CAPSULE}
          backdrop=".inputZone" swell={false} pull={false} />
      )}
      {children}
    </div>
  )
}
