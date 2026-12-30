import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Scissors, Trash2, Plus } from 'lucide-react'
import { useT } from '../i18n'
import { clamp } from '../engine/dsp'
import type { Summary } from '../engine/analysis/contour'
import { pitchOffset, type Clip, type Point, type Source } from '../timeline/model'
import {
  atPhrase,
  blankPhrase,
  frequency,
  midi,
  segments,
  setPhrase,
  shiftPhrase,
  suggestPitch,
  type Phrase,
  type Candidate,
} from '../timeline/phrases'
import { Slider, NumberBox, Toggle } from './ui'
type Props = {
  s: Source
  c: Clip
  summary?: Summary
  apply: (f: (x: Clip) => void, key?: string) => void
}
const order = (points: Point[], old: number, next: Point) =>
  points
    .filter((x) => x.sample !== old && x.sample !== next.sample)
    .concat(next)
    .sort((a, b) => a.sample - b.sample)
function divisions(notes: Candidate[], phrases?: Phrase[]) {
  if (!phrases?.length) return notes
  const edges = [...new Set(phrases.flatMap((z) => [z.from, z.until]))].sort((a, b) => a - b)
  let index = 0
  const result: Candidate[] = []
  for (const note of notes) {
    let from = note.from
    while (index < edges.length && edges[index] < note.until) {
      const until = edges[index++]
      if (until <= from) continue
      result.push({ ...note, from, until })
      from = until
    }
    result.push({ ...note, from })
  }
  return result
}
export function PitchEditor({ s, c, summary, apply }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    t = useT(),
    pitch = summary?.pitch
  const [notes, mode] = useState(false),
    [cursor, select] = useState(c.from)
  const [ghost, preview] = useState<{ old: number; point: Point }>()
  const [limit, restrict] = useState(3),
    [split, cut] = useState(0.5)
  const [zoom, scale] = useState(1),
    [view, scroll] = useState(0)
  const span = (c.until - c.from) / zoom,
    begin = c.from + view * (c.until - c.from - span),
    end = begin + span
  const visible = c.curve.filter((x) => x.sample >= c.from && x.sample <= c.until)
  const chosen = visible.find((x) => x.sample === cursor) ?? visible[0]
  const candidates = useMemo(
    () => (pitch ? segments(pitch, s, { from: c.from, until: c.until }, summary?.attacks) : []),
    [pitch, s, c.from, c.until, summary?.attacks],
  )
  const rows = useMemo(() => divisions(candidates, c.phrases), [candidates, c.phrases])
  const active = Math.max(
    0,
    rows.findIndex((n) => n.from <= cursor && n.until > cursor),
  )
  const row = rows[active]
  const changed = row && atPhrase(c.phrases, row.from)
  const phrase = row && {
    ...(changed ?? blankPhrase(row.from, row.until)),
    from: row.from,
    until: row.until,
  }
  function write(fn: (x: Clip) => void, key?: string) {
    apply((x) => {
      if (!x.voice) x.tuneDry = true
      fn(x)
    }, key)
  }
  function focus(sample: number) {
    select(sample)
    if (zoom !== 1 && (sample < begin || sample >= end))
      scroll(clamp((sample - c.from - span * 0.5) / (c.until - c.from - span)))
  }
  function set(p: Partial<Phrase>, group?: string) {
    if (!row) return
    write((x) => setPhrase(x, { ...phrase, ...p }), group)
    focus(row.from)
  }
  const shown = ghost ? order(c.curve, ghost.old, ghost.point) : c.curve
  useLayoutEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    function draw() {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      const dpr = clamp(devicePixelRatio, 1, 3)
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      ctx.scale(dpr, dpr)
      const colors = getComputedStyle(el)
      const x = (n: number) => ((n - begin) * w) / span
      const y = (v: number) => h * (0.5 - clamp(v, -12, 12) / 27)
      const base = midi(pitch?.median || 220)
      const curveY = (v: number) => y((midi(v) - base) * 0.68)
      const teal = colors.getPropertyValue('--success'),
        ink = colors.getPropertyValue('--ink')
      ctx.fillStyle = colors.getPropertyValue('--line')
      for (let i = -12; i <= 12; i += 3) ctx.fillRect(0, y(i), w, i === 0 ? 1.5 : 0.55)
      for (let j = 1; j < 8; j++) ctx.fillRect((j * w) / 8, 0, 0.6, h)
      if (pitch) {
        const hop = pitch.hop * s.rate
        const a = Math.max(0, Math.floor(begin / hop)),
          b = Math.min(pitch.hz.length, Math.ceil(end / hop))
        const stride = Math.max(1, Math.floor((b - a) / w / 2))
        ctx.fillStyle = teal
        for (let i = a; i < b; i += stride) {
          const hz = pitch.hz[i]
          if (!hz) continue
          const confidence = pitch.confidence[i],
            ox = x(i * hop)
          ctx.globalAlpha = (notes ? 0.34 : 1) * confidence
          ctx.fillRect(ox, curveY(hz), 1 + (hop * stride * w) / span, 1.7)
          ctx.fillRect(ox, h - 6, Math.max(1, (hop * stride * w) / span), Math.ceil(6 * confidence))
        }
      }
      ctx.globalAlpha = 1
      if (notes) {
        rows.forEach((r, j) => {
          if (r.until < begin || r.from > end) return
          const note = atPhrase(c.phrases, r.from)
          const left = x(r.from),
            width = Math.max(1, x(r.until) - left - 1)
          const top = curveY(r.hz)
          ctx.fillStyle = ink
          ctx.globalAlpha = j === active ? 0.25 : 0.08
          ctx.fillRect(left, top - 9, width, 18)
          ctx.globalAlpha = j === active ? 1 : 0.6
          ctx.strokeStyle = ink
          ctx.lineWidth = j === active ? 2 : 1.2
          ctx.beginPath()
          const n = clamp(Math.ceil(width), 2, w)
          for (let k = 0; k <= n; k++) {
            const at = r.from + ((r.until - r.from) * k) / n
            const delta = note ? shiftPhrase(note, at, s.rate) : 0
            const target = top - (0.68 * delta * h) / 27
            if (!k) ctx.moveTo(left, target)
            else ctx.lineTo(left + (width * k) / n, target)
          }
          ctx.stroke()
        })
      } else {
        ctx.strokeStyle = ink
        ctx.lineWidth = 1.8
        ctx.beginPath()
        for (let k = 0; k <= w; k++) {
          const v = y(pitchOffset(shown, begin + (span * k) / w))
          if (!k) ctx.moveTo(k, v)
          else ctx.lineTo(k, v)
        }
        ctx.stroke()
        for (const pt of shown) {
          if (pt.sample < begin || pt.sample > end) continue
          ctx.beginPath()
          ctx.fillStyle = ink
          ctx.arc(
            x(pt.sample),
            y(pt.steps),
            pt.sample === (ghost?.point.sample ?? chosen?.sample) ? 5 : 3.4,
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }
    draw()
    const ob = new ResizeObserver(draw),
      theme = new MutationObserver(draw)
    ob.observe(el)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      ob.disconnect()
      theme.disconnect()
    }
  }, [active, notes, c, pitch, s, begin, span, end, shown, ghost, chosen, rows])
  function coords(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      sample: clamp(
        Math.round(begin + (span * (e.clientX - rect.left)) / rect.width),
        c.from,
        c.until,
      ),
      steps: clamp(Math.round(270 * (0.5 - (e.clientY - rect.top) / rect.height)) / 10, -12, 12),
    }
  }
  function add(old: number, point: Point) {
    write((x) => {
      x.curve = order(x.curve, old, point)
    })
    focus(point.sample)
  }
  return (
    <div className="pitch-editor">
      <div className="segment">
        {[false, true].map((v, i) => (
          <button
            key={i}
            aria-pressed={v === notes}
            data-testid={i ? 'notes-view' : 'bend-view'}
            onClick={() => mode(v)}
          >
            {i ? t('音节', 'Notes') : t('F0 曲线', 'F0 curve')}
          </button>
        ))}
      </div>
      <canvas
        ref={canvas}
        data-testid="pitch-canvas"
        aria-label={t('音高轨迹与置信度', 'Pitch and confidence')}
        onPointerDown={(e) => {
          if (!e.isPrimary) return
          const point = coords(e)
          if (notes) {
            const row = rows.find((r) => point.sample >= r.from && point.sample < r.until)
            if (row) focus(row.from)
            return
          }
          e.currentTarget.setPointerCapture(e.pointerId)
          const old = visible.find(
            (k) =>
              (Math.abs(k.sample - point.sample) * e.currentTarget.clientWidth) / span < 11 &&
              Math.abs(k.steps - point.steps) < 2,
          )
          preview({ old: old?.sample ?? -1, point: old ?? point })
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId) && ghost)
            preview({ ...ghost, point: coords(e) })
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId) && ghost) {
            add(ghost.old, ghost.point)
            preview(undefined)
          }
        }}
        onPointerCancel={() => preview(undefined)}
        onLostPointerCapture={() => preview(undefined)}
      />
      <div className="row">
        <small>
          {((begin - c.from) / s.rate).toFixed(2)}–{((end - c.from) / s.rate).toFixed(2)} s
        </small>
        <select
          aria-label={t('音高缩放', 'Pitch zoom')}
          className="pitch-zoom"
          value={zoom}
          onChange={(e) => scale(+e.target.value)}
        >
          {[1, 2, 4, 8, 16, 32, 64].map((z) => (
            <option key={z} value={z}>
              {z}×
            </option>
          ))}
        </select>
      </div>
      {zoom > 1 && (
        <Slider
          label={t('查看位置', 'View position')}
          value={view}
          min={0}
          max={1}
          step={0.001}
          set={scroll}
        />
      )}
      <small>
        {t('青色为估算 F0，底边深浅显示置信度。', 'Teal shows F0. Lower strip shows confidence. ')}
        {notes
          ? t(
              '紫色为目标，静音或低置信度不吸附。',
              'Violet shows targets. Low confidence and silence stay free.',
            )
          : t('拖动紫点调整弯音，松开后生效。', 'Drag the violet points and release to apply.')}
      </small>
      {notes ? (
        !row ? (
          <small>
            {t('没有稳定音节，可改用手动画点。', 'No stable frames. Try manual points.')}
          </small>
        ) : (
          <>
            <div className="row note-navigation">
              <button
                className="mini"
                disabled={!active}
                aria-label={t('上个音节', 'Previous note')}
                onClick={() => focus(rows[active - 1].from)}
              >
                <ChevronLeft />
              </button>
              <NumberBox
                min={1}
                max={rows.length}
                step={1}
                label={t('音节', 'Note') + ' / ' + rows.length}
                value={active + 1}
                set={(i) => focus(rows[Math.round(i) - 1].from)}
              />
              <button
                className="mini"
                disabled={active + 1 >= rows.length}
                aria-label={t('下个音节', 'Next note')}
                onClick={() => focus(rows[active + 1].from)}
              >
                <ChevronRight />
              </button>
            </div>
            <small>
              {((row.from - c.from) / s.rate).toFixed(3)}–
              {((row.until - c.from) / s.rate).toFixed(3)} s · {row.hz.toFixed(1)} Hz ·{' '}
              {Math.round(row.confidence * 100)}%
            </small>
            <div className="fields">
              <NumberBox
                label={t('目标 Hz', 'Target Hz')}
                value={frequency(midi(row.hz) + phrase.steps)}
                min={frequency(midi(row.hz) - limit)}
                max={frequency(midi(row.hz) + limit)}
                set={(hz) => set({ steps: clamp(midi(hz) - midi(row.hz), -limit, limit) })}
              />
              <NumberBox
                label={t('范围 ±st', 'Range ±st')}
                min={0.1}
                max={12}
                step={0.1}
                value={limit}
                set={restrict}
              />
            </div>
            <div className="row">
              <button
                data-testid="suggest-note"
                className="mini"
                onClick={() => {
                  const { steps, amount } = suggestPitch(row, 0.62, limit)
                  set({ steps, amount })
                }}
              >
                {t('采用建议', 'Apply suggestion')}
              </button>
              <button
                className="mini"
                disabled={!changed}
                onClick={() => set(blankPhrase(row.from, row.until))}
              >
                {t('还原音节', 'Reset note')}
              </button>
            </div>
            <Slider
              label={t('音节偏移', 'Note shift')}
              value={phrase.steps}
              min={-Math.max(limit, Math.abs(phrase.steps))}
              max={Math.max(limit, Math.abs(phrase.steps))}
              step={0.01}
              unit=" st"
              set={(steps) => set({ steps: clamp(steps, -limit, limit) }, 'note-step')}
            />
            <Slider
              label={t('修正强度', 'Correction')}
              value={phrase.amount}
              min={0}
              max={1}
              step={0.01}
              set={(amount) => set({ amount }, 'note-amount')}
            />
            <Slider
              label={t('滑音', 'Glide')}
              value={phrase.slide}
              min={0}
              max={500}
              unit=" ms"
              set={(slide) => set({ slide }, 'note-slide')}
            />
            <Slider
              label={t('音节力度', 'Note gain')}
              value={phrase.gain}
              min={-18}
              max={12}
              step={0.1}
              unit=" dB"
              set={(gain) => set({ gain }, 'note-gain')}
            />
            <Slider
              label={t('音节颤音', 'Note vibrato')}
              value={phrase.vibrato}
              min={0}
              max={2}
              step={0.01}
              unit=" st"
              set={(vibrato) => set({ vibrato }, 'note-depth')}
            />
            <Slider
              label={t('音节颤速', 'Note rate')}
              value={phrase.rate}
              min={2}
              max={10}
              step={0.1}
              unit=" Hz"
              set={(rate) => set({ rate }, 'note-vibrato')}
            />
            <Slider
              label={t('音节分界', 'Note boundary')}
              value={split}
              min={0.1}
              max={0.9}
              step={0.01}
              set={cut}
            />
            <button
              className="mini"
              data-testid="cut-note"
              disabled={(row.until - row.from) * Math.min(split, 1 - split) < s.rate * 0.03}
              onClick={() => {
                const edge = Math.round(row.from + split * (row.until - row.from))
                write((x) => {
                  setPhrase(x, { ...phrase, until: edge })
                  setPhrase(x, { ...phrase, from: edge })
                })
                focus(edge)
                cut(0.5)
              }}
            >
              <Scissors />
              {t('分为两段', 'Split note')}
            </button>
            {!!c.phrases?.length && (
              <button
                className="mini"
                onClick={() =>
                  write((x) => {
                    delete x.phrases
                  })
                }
              >
                {t('清除本片段音节编辑', 'Clear note edits')}
              </button>
            )}
          </>
        )
      ) : (
        <>
          <div className="row">
            <button
              className="mini"
              onClick={() => add(-1, { sample: Math.round(begin + span / 2), steps: 0 })}
            >
              <Plus />
              {t('控制点', 'Point')}
            </button>
            <button
              className="mini"
              disabled={!visible.length}
              onClick={() =>
                write((x) => {
                  x.curve = x.curve.filter((z) => z.sample < c.from || z.sample > c.until)
                })
              }
            >
              {t('清除', 'Clear')}
            </button>
          </div>
          {chosen && (
            <>
              <select
                aria-label={t('选取控制点', 'Select point')}
                value={chosen.sample}
                onChange={(e) => focus(+e.target.value)}
              >
                {visible.map((p) => (
                  <option value={p.sample} key={p.sample}>
                    {((p.sample - c.from) / s.rate).toFixed(3)} s · {p.steps.toFixed(1)} st
                  </option>
                ))}
              </select>
              <NumberBox
                label={t('素材采样点', 'Source sample')}
                value={chosen.sample}
                min={c.from}
                max={c.until}
                step={1}
                set={(v) => add(chosen.sample, { ...chosen, sample: Math.round(v) })}
              />
              <Slider
                label={t('弯音', 'Bend')}
                min={-12}
                max={12}
                step={0.1}
                value={chosen.steps}
                unit=" st"
                set={(steps) =>
                  write((x) => {
                    const a = x.curve.find((v) => v.sample === chosen.sample)
                    if (a) a.steps = steps
                  }, 'bend')
                }
              />
              <button
                className="mini"
                onClick={() =>
                  write((x) => {
                    x.curve = x.curve.filter((k) => k.sample !== chosen.sample)
                  })
                }
              >
                <Trash2 />
                {t('移除该点', 'Remove point')}
              </button>
            </>
          )}
          <Slider
            label={t('颤音深度', 'Vibrato')}
            min={0}
            max={2}
            step={0.01}
            unit=" st"
            value={c.vibrato}
            set={(v) => write((x) => (x.vibrato = v), 'vibrato')}
          />
          <Slider
            label={t('颤音速率', 'Vibrato rate')}
            min={2}
            max={10}
            step={0.1}
            unit=" Hz"
            value={c.vibratoRate ?? 5.3}
            set={(v) => write((x) => (x.vibratoRate = v), 'vibrato-rate')}
          />
        </>
      )}
      {!c.voice && (
        <Toggle on={!!c.tuneDry} set={(v) => apply((x) => (x.tuneDry = v))}>
          {t('应用原声调音', 'Tune original audio')}
        </Toggle>
      )}
    </div>
  )
}
