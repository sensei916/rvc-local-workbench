import { useRef } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Layer } from '../glass'
import { useT } from '../../i18n'
export function Tuner({
  pitch,
  set,
}: {
  pitch: number
  set: (v: number) => void
}) {
  const t = useT(),
    drag = useRef({ x: 0, v: 0 })
  const change = (n: number) => set(Math.min(24, Math.max(-24, Math.round(n))))
  const read = (e: React.PointerEvent<HTMLDivElement>, snap = false) => {
    const rect = e.currentTarget.getBoundingClientRect(),
      v = ((e.clientX - rect.left) / rect.width - 0.5) * 48
    const near = Math.round(v / 12) * 12
    change(snap && Math.abs(near) <= 12 && Math.abs(near - v) < 1.3 ? near : v)
  }
  return (
    <div className="tune">
      <button
        onClick={() => change(pitch - 1)}
        aria-label={t('降低半音', 'Down one semitone')}
      >
        <Minus />
      </button>
      <div
        className="dial"
        tabIndex={0}
        role="slider"
        aria-label={t('变调', 'Pitch')}
        aria-valuemin={-24}
        aria-valuemax={24}
        aria-valuenow={pitch}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, v: pitch }
          read(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) read(e)
        }}
        onPointerUp={(e) => read(e, true)}
        onKeyDown={(e) => {
          if (
            [
              'ArrowLeft',
              'ArrowDown',
              'ArrowRight',
              'ArrowUp',
              'Home',
              'End',
            ].includes(e.key)
          ) {
            e.preventDefault()
            change(
              e.key === 'End'
                ? 24
                : e.key === 'Home'
                  ? -24
                  : pitch +
                    (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1),
            )
          }
        }}
      >
        {Array.from({ length: 49 }, (_, i) => (
          <i
            key={i}
            className={
              (i % 6 === 0 ? 'long ' : '') + (i === pitch + 24 ? 'hot' : '')
            }
            style={{ left: (i / 48) * 100 + '%' }}
          >
            {i % 12 === 0 && (
              <small>
                {i > 24 ? '+' : ''}
                {i - 24}
              </small>
            )}
          </i>
        ))}
        <b data-glass-host="" style={{ left: ((pitch + 24) / 48) * 100 + '%' }}>
          <Layer still />
        </b>
      </div>
      <button
        onClick={() => change(pitch + 1)}
        aria-label={t('升高半音', 'Up one semitone')}
      >
        <Plus />
      </button>
    </div>
  )
}
