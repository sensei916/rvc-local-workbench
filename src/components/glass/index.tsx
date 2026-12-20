import {
  createContext,
  useContext,
  useRef,
  useEffect,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { GlassLayer, GlassStyles } from '../liquid-glass/glass-layer'
import { GlassLens } from '../liquid-glass/glass-lens'
import { GlassCard } from '../liquid-glass/glass-card'
import { GlassActionButton } from '../liquid-glass/glass-action-button'
import { GlassSlideToConfirm } from '../liquid-glass/glass-slide-to-confirm'
import { X } from 'lucide-react'
import { useT } from '../../i18n'
export { GlassStyles, GlassSlideToConfirm, GlassActionButton }
export const Power = createContext(true)
export function Layer({
  clear = false,
  still = false,
}: {
  clear?: boolean
  still?: boolean
}) {
  const active = useContext(Power)
  return active ? (
    <GlassLayer
      material={clear ? 'clear' : 'tinted'}
      tint={clear ? 0.25 : undefined}
      blur={clear ? 4 : 0}
      swell={!still}
      pull={!still}
    />
  ) : null
}
export function Glass({
  clear,
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { clear?: boolean }) {
  return (
    <button {...props} data-glass-host="" className={'press ' + className}>
      <Layer clear={clear} />
      <span>{children}</span>
    </button>
  )
}
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
  kind = '',
}: {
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
        <button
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
  label,
  on,
  change,
}: {
  label: string
  on: boolean
  change: () => void
}) {
  return (
    <button role="switch" aria-checked={on} className="toggle" onClick={change}>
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
  name,
  v,
  min = 0,
  max = 1,
  step = 0.01,
  set,
  unit = '',
}: {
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
        <input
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
export function Sheet({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    t = useT()
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => {
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="sheet">
        <div className="sheetHead">
          <h2>{title}</h2>
          <Glass aria-label={t('关闭', 'Close')} onClick={close}>
            <X />
          </Glass>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Capsule({ children }: { children: ReactNode }) {
  const active = useContext(Power)
  return active ? (
    <GlassCard tint={0.32} blur={5} className="rounded-full capsule">
      {children}
    </GlassCard>
  ) : (
    <div className="capsule">{children}</div>
  )
}
