import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useContext,
  type CSSProperties,
  type PointerEvent as PE,
} from 'react'
import {
  Layers3,
  Plus,
  Scissors,
  Trash2,
  Copy,
  Magnet,
  ZoomIn,
  ZoomOut,
  Undo2,
  Redo2,
  SlidersHorizontal,
  ArrowRightLeft,
  PanelLeft,
  AudioLines,
  Scan,
  Repeat2,
  ListMusic,
  LockKeyhole,
  Flag,
} from 'lucide-react'
import { Arrange } from './Arrange'
import { clock, English, useT } from '../i18n'
import {
  allClips,
  endTick,
  uid,
  colors,
  durationTick,
  seconds,
  sourceOf,
  tick,
  trim,
  snapAt,
  lengthSeconds,
  split,
  duplicate,
  newLane,
  type Clip,
  type Project,
  type Lane,
} from '../timeline/model'
import { Elapsed, Playhead } from './ClockView'
import { clamp } from '../engine/dsp'
import type { Summary } from '../engine/analysis/contour'
import type { Voice } from '../contracts/engine'
import { Wave, Icon, secondsText, nameOf, useSummary, type Edit } from './ui'
type Props = {
  p: Project
  edit: Edit
  sel: string[]
  select: (ids: string[]) => void
  active: string
  activate: (id: string) => void
  voices: Voice[]
  cursor: () => number
  seek: (s: number) => void
  cache: Record<string, Summary>
  store: (id: string, x: Summary) => void
  add: () => void
  choose: () => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  duet: boolean
  issue: (e: unknown) => void
  inspector: () => void
  library: () => void
}
const getX = (e: PE<HTMLElement>, el: HTMLElement) => e.clientX - el.getBoundingClientRect().left
function AudioClip({
  p,
  c,
  selected,
  zoom,
  view,
  visible,
  voices,
  cache,
  store,
  down,
  focus,
}: {
  focus: () => void
  p: Project
  c: Clip
  selected: boolean
  zoom: number
  view: number
  visible: number
  voices: Voice[]
  cache: Props['cache']
  store: Props['store']
  down: (e: PE<HTMLElement>, c: Clip, edge?: 'start' | 'end') => void
}) {
  const t = useT(),
    en = useContext(English),
    s = sourceOf(p, c),
    summary = useSummary(s, cache, store)
  const x = seconds(c.at) * zoom,
    w = Math.max(2, seconds(durationTick(p, c)) * zoom)
  const lo = Math.max(0, view - x - 40),
    hi = Math.min(w, view + visible - x + 40)
  const v = voices.find((v) => v.id === c.voice)
  if (hi <= lo) return null
  return (
    <div
      className={'clip ' + (selected ? 'selected' : '')}
      data-clip={c.id}
      data-lock={c.locked || undefined}
      role="button"
      tabIndex={0}
      aria-label={c.name}
      aria-pressed={selected}
      style={{ left: x, width: w }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          e.stopPropagation()
          focus()
        }
      }}
      onPointerDown={(e) => down(e, c)}
    >
      <div className="clip-face" style={{ left: lo, width: hi - lo }}>
        <div>
          <b>
            {c.locked && <LockKeyhole size={12} />}
            {v ? nameOf(v, en) : c.voice ? t('模型缺失', 'Missing model') : c.name}
          </b>
          {c.controls.pitch !== undefined && (
            <small>
              {c.controls.pitch > 0 ? '+' : ''}
              {c.controls.pitch} st
            </small>
          )}
        </div>
        <Wave
          summary={summary}
          source={s}
          from={c.from}
          until={c.until}
          start={lo / w}
          end={hi / w}
          dense
          color="currentColor"
        />
      </div>
      {!!c.fadeIn && (
        <i className="fade left" style={{ width: Math.min(w, (c.fadeIn / 1000) * zoom) }} />
      )}
      {!!c.fadeOut && (
        <i className="fade right" style={{ width: Math.min(w, (c.fadeOut / 1000) * zoom) }} />
      )}
      {selected &&
        !c.locked &&
        w > 32 &&
        (['start', 'end'] as const).map((edge) => (
          <i key={edge} className={'trim ' + edge} onPointerDown={(e) => down(e, c, edge)} />
        ))}
    </div>
  )
}
export function Timeline(props: Props) {
  const {
    p,
    edit,
    sel,
    select,
    active,
    activate,
    cursor,
    seek,
    voices,
    cache,
    store,
    duet,
    issue,
  } = props
  const t = useT()
  const [arranging, arrange] = useState(false)
  const [mode, tool] = useState<'move' | 'box' | 'loop'>('move')
  const [rect, draw] = useState<{ x: number; y: number; width: number; height: number }>()
  const visibleTracks = p.tracks.filter((l) => !l.hidden)
  const locked = p.tracks.some((l) =>
    l.clips.some((x) => sel.includes(x.id) && (x.locked || l.locked)),
  )
  const [zoomFactor, zoomTo] = useState(1),
    [view, scroll] = useState(0),
    [size, width] = useState(620),
    [bars, scale] = useState(false)
  const [drag, ghost] = useState<{
    id: string
    dx: number
    edge?: 'start' | 'end'
    target?: string
  }>()
  const region = useRef<HTMLDivElement>(null),
    ruler = useRef<HTMLDivElement>(null)
  const [fade, cross] = useState(90),
    [multiple, multiMode] = useState(false)
  const projectLength = lengthSeconds(p)
  const baseZoom = Math.max(0.1, (size - 16) / Math.max(6, projectLength * 1.035))
  const zoom = Math.min(3200, baseZoom * zoomFactor)
  const gestureEpoch = useRef(0)
  const pivot = useRef<{ time: number; x: number } | undefined>(undefined)
  const zoomState = useRef({ zoom, zoomFactor })
  useLayoutEffect(() => {
    zoomState.current = { zoom, zoomFactor }
  }, [zoom, zoomFactor])
  const content = Math.min(
    16000000,
    Math.max(size, Math.ceil(projectLength * zoom) + Math.round(0.8 * zoom)),
  )
  const selected = allClips(p).find((c) => sel[0] === c.id)
  const samples = [
    0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 240, 600, 1200, 3600,
  ]
  const step = bars
    ? ((60 * p.meter) / p.bpm) * Math.max(1, Math.ceil(63 / (((60 * p.meter) / p.bpm) * zoom)))
    : (samples.find((s) => s * zoom > 60) ?? 3600)
  const ticks = Array.from(
    { length: Math.min(600, Math.ceil(size / zoom / step) + 3) },
    (_, i) => (Math.floor(view / (zoom * step)) + i) * step,
  )
  const action = (f: () => void) => {
    try {
      f()
    } catch (e) {
      issue(e)
    }
  }
  function gesture(e: PE<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return
    const target = e.currentTarget
    const ox = getX(e, target),
      oy = e.clientY - target.getBoundingClientRect().top
    if (mode === 'move') {
      seek(clamp(ox / zoom, 0, projectLength))
      return
    }
    e.preventDefault()
    const id = e.pointerId,
      epoch = gestureEpoch.current
    target.setPointerCapture(id)
    const measure = (ev: PointerEvent) => {
      const bounds = target.getBoundingClientRect(),
        x = clamp(ev.clientX - bounds.left, 0, bounds.width),
        y = clamp(ev.clientY - bounds.top, 0, bounds.height)
      return {
        x: Math.min(ox, x),
        y: mode === 'loop' ? 0 : Math.min(oy, y),
        width: Math.abs(x - ox),
        height: mode === 'loop' ? bounds.height : Math.abs(y - oy),
      }
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId === id && epoch === gestureEpoch.current) draw(measure(ev))
    }
    const finish = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      target.removeEventListener('pointermove', move)
      target.removeEventListener('pointerup', finish)
      target.removeEventListener('pointercancel', finish)
      draw(undefined)
      if (ev.type === 'pointercancel' || epoch !== gestureEpoch.current) return
      const r = measure(ev)
      const a = tick(clamp(r.x / zoom, 0, projectLength)),
        b = tick(clamp((r.x + r.width) / zoom, 0, projectLength))
      if (mode === 'loop') {
        const from = Math.min(tick(projectLength), snapAt(p, a, p.snap && !ev.altKey)),
          until = Math.min(tick(projectLength), snapAt(p, b, p.snap && !ev.altKey))
        if (until > from + tick(0.015)) {
          edit((q) => {
            q.region = { from, until }
            q.loop = true
          })
          seek(seconds(from))
        }
      } else {
        const ids: string[] = ev.shiftKey ? [...sel] : []
        const origin = target.getBoundingClientRect().top
        for (const el of Array.from(target.querySelectorAll<HTMLElement>('[data-lane]'))) {
          const box = el.getBoundingClientRect()
          if (box.bottom - origin < r.y || box.top - origin > r.y + r.height) continue
          const lane = p.tracks.find((l) => l.id === el.dataset.lane)!
          for (const c of lane.clips)
            if (endTick(p, c) > a && c.at <= b && !ids.includes(c.id)) ids.push(c.id)
        }
        select(ids)
        const l = p.tracks.find((x) => x.clips.some((z) => z.id === ids[0]))
        if (l) activate(l.id)
      }
      tool('move')
    }
    target.addEventListener('pointermove', move)
    target.addEventListener('pointerup', finish)
    target.addEventListener('pointercancel', finish)
  }
  function divide(ms = 0) {
    if (!selected || locked) return
    let second = ''
    action(() => {
      edit((q) => {
        second = split(q, selected.id, tick(cursor()), ms).id
      })
      if (second) select([second])
    })
  }
  function copy() {
    if (locked) return
    let ids: string[] = []
    edit((q) => {
      ids = sel.map((id) => duplicate(q, id).id)
    })
    select(ids)
  }
  function remove() {
    if (locked) return
    edit((q) => {
      for (const lane of q.tracks) lane.clips = lane.clips.filter((c) => !sel.includes(c.id))
    })
    select([])
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        e.defaultPrevented ||
        document.querySelector('dialog[open]') ||
        /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test((e.target as HTMLElement)?.tagName)
      )
        return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        select(visibleTracks.flatMap((l) => l.clips.map((c) => c.id)))
        return
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (e.key.toLowerCase() === 'm' && p.markers.length < 2048 && projectLength) {
          edit((q) => {
            q.markers.push({
              id: uid(),
              name: 'M' + (q.markers.length + 1),
              at: tick(clamp(cursor(), 0, projectLength)),
            })
          })
          return
        }
        if (e.key.toLowerCase() === 'l' && projectLength) {
          edit((q) => {
            q.region ??= { from: 0, until: tick(projectLength) }
            q.loop = !q.loop
          })
          return
        }
        if (e.key === 'Escape') {
          tool('move')
          select([])
          return
        }
      }
      if (sel.length && ['Backspace', 'Delete'].includes(e.key)) {
        e.preventDefault()
        remove()
      }
      if (sel.length && e.key.toLowerCase() === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        copy()
      }
      if (sel.length && e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        divide(duet ? fade : 0)
      }
      if (!locked && sel.length && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        const d = tick((e.shiftKey ? 0.1 : 0.01) * (e.key === 'ArrowLeft' ? -1 : 1))
        edit(
          (q) =>
            allClips(q).forEach((c) => {
              if (sel.includes(c.id)) c.at = Math.max(0, c.at + d)
            }),
          'nudge',
        )
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useLayoutEffect(() => {
    const el = region.current!
    const listener = new ResizeObserver(() => width(Math.max(120, el.clientWidth)))
    listener.observe(el)
    const xAt = (clientX: number) =>
      clamp(clientX - el.getBoundingClientRect().left, 0, el.clientWidth)
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const x = xAt(e.clientX)
        pivot.current = { time: (el.scrollLeft + x) / zoomState.current.zoom, x }
        zoomTo((z) => clamp(z * Math.exp(-0.004 * e.deltaY), 0.5, 1024))
      }
    }
    // A second finger transfers ownership to the viewport. An earlier
    // pointerup is no longer allowed to commit edits even after pinch ends.
    const invalidate = () => {
      gestureEpoch.current++
      ghost(undefined)
      draw(undefined)
    }
    const extra = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !e.isPrimary) invalidate()
    }
    let distance = 0,
      start = 1,
      anchor = 0
    const pinch = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        distance = 0
        if (e.touches.length > 2) invalidate()
        return
      }
      if (e.cancelable) e.preventDefault()
      const [a, b] = [e.touches[0], e.touches[1]]
      const d = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)
      const x = xAt((a.clientX + b.clientX) / 2)
      if (!distance || e.type === 'touchstart') {
        invalidate()
        distance = d
        start = zoomState.current.zoomFactor
        anchor = (el.scrollLeft + x) / zoomState.current.zoom
        return
      }
      pivot.current = { time: anchor, x }
      zoomTo(clamp((start * d) / distance, 0.5, 1024))
    }
    el.addEventListener('pointerdown', extra, true)
    el.addEventListener('touchstart', pinch, { passive: false })
    el.addEventListener('touchcancel', pinch)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('touchmove', pinch, { passive: false })
    el.addEventListener('touchend', pinch)
    return () => {
      listener.disconnect()
      el.removeEventListener('pointerdown', extra, true)
      el.removeEventListener('touchstart', pinch)
      el.removeEventListener('touchcancel', pinch)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('touchmove', pinch)
      el.removeEventListener('touchend', pinch)
    }
  }, [])
  useLayoutEffect(() => {
    const anchor = pivot.current
    if (region.current)
      region.current.scrollLeft = Math.max(
        0,
        anchor ? anchor.time * zoom - anchor.x : cursor() * zoom - size * 0.38,
      )
    pivot.current = undefined
  }, [zoomFactor])
  function down(e: PE<HTMLElement>, c: Clip, edge?: 'start' | 'end') {
    if (mode !== 'move' || e.button !== 0 || !e.isPrimary) return
    e.stopPropagation()
    const startX = e.clientX,
      startY = e.clientY,
      pointer = e.pointerId,
      epoch = gestureEpoch.current
    const multi = multiple || e.shiftKey || e.ctrlKey || e.metaKey
    const ids = multi
      ? sel.includes(c.id)
        ? sel.filter((id) => id !== c.id)
        : [c.id, ...sel]
      : sel.includes(c.id) && sel.length > 1
        ? sel
        : [c.id]
    select(ids)
    activate(p.tracks.find((t) => t.clips.some((x) => x.id === c.id))!.id)
    if (multi) return
    if (p.tracks.some((l) => l.clips.some((x) => ids.includes(x.id) && (l.locked || x.locked)))) {
      const r = region.current!
      seek(
        clamp((e.clientX - r.getBoundingClientRect().left + r.scrollLeft) / zoom, 0, projectLength),
      )
      return
    }
    const el = e.currentTarget
    el.setPointerCapture(pointer)
    let last = 0,
      target: string | undefined,
      moved = false
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer || epoch !== gestureEpoch.current) return
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return
      moved = true
      const raw = (ev.clientX - startX) / zoom,
        anchor = c.at + (edge === 'end' ? durationTick(p, c) : 0)
      last = snapAt(p, anchor + tick(raw), !ev.altKey && p.snap) - anchor
      if (!edge && ids.length === 1)
        target = document
          .elementFromPoint(ev.clientX, ev.clientY)
          ?.closest<HTMLElement>('[data-lane]')?.dataset.lane
      ghost({ id: c.id, dx: last, edge, target })
    }
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
      el.removeEventListener('pointercancel', end)
      ghost(undefined)
      if (ev.type === 'pointercancel' || epoch !== gestureEpoch.current) return
      if (!moved && !edge) {
        const x =
          ev.clientX - region.current!.getBoundingClientRect().left + region.current!.scrollLeft
        seek(clamp(x / zoom, 0, projectLength))
        return
      }
      if (!moved) return
      edit((q) => {
        const clips = allClips(q).filter((x) => ids.includes(x.id))
        if (edge)
          trim(
            q,
            clips.find((x) => x.id === c.id)!,
            edge,
            last,
          )
        else {
          const delta = Math.max(last, -Math.min(...clips.map((x) => x.at)))
          for (const a of clips) a.at += delta
          const destination = q.tracks.find((t) => t.id === target)
          if (destination && clips.length === 1 && !destination.clips.includes(clips[0])) {
            q.tracks.forEach((t) => (t.clips = t.clips.filter((x) => x.id !== c.id)))
            destination.clips.push(clips[0])
            activate(destination.id)
          }
        }
      })
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }
  function label(s: number) {
    return bars
      ? String(1 + Math.round(s / ((60 * p.meter) / p.bpm)))
      : step >= 1
        ? clock(s)
        : s.toFixed(step < 0.1 ? 2 : 1)
  }
  const laneEdit = (lane: Lane, fn: (t: Lane) => void) =>
    edit((q) => fn(q.tracks.find((l) => l.id === lane.id)!))
  return (
    <section className="timeline panel">
      <div className="arrange-head">
        <div className="tool-row">
          <Icon title={t('撤销', 'Undo')} onClick={props.undo} disabled={!props.canUndo}>
            <Undo2 />
          </Icon>
          <Icon title={t('重做', 'Redo')} onClick={props.redo} disabled={!props.canRedo}>
            <Redo2 />
          </Icon>
          <i className="rule" />
          <Icon
            title={t('在播放头分割', 'Split at playhead')}
            data-testid="split"
            disabled={!selected || locked}
            onClick={() => divide(duet ? fade : 0)}
          >
            <Scissors />
          </Icon>
          <Icon title={t('复制片段', 'Duplicate')} disabled={!sel.length || locked} onClick={copy}>
            <Copy />
          </Icon>
          <Icon
            title={t('移除片段', 'Remove clips')}
            disabled={!sel.length || locked}
            onClick={remove}
          >
            <Trash2 />
          </Icon>
          <Icon
            title={t('吸附到十六分音符', 'Snap to sixteenths')}
            aria-pressed={p.snap}
            onClick={() => edit((q) => (q.snap = !q.snap))}
          >
            <Magnet />
          </Icon>
          <Icon
            title={t('框选片段', 'Box select')}
            data-testid="box-select"
            disabled={!projectLength}
            aria-pressed={mode === 'box'}
            onClick={() => tool(mode === 'box' ? 'move' : 'box')}
          >
            <Scan />
          </Icon>
          <Icon
            title={t('拖出循环区', 'Draw a loop')}
            data-testid="draw-loop"
            disabled={!projectLength}
            aria-pressed={mode === 'loop'}
            onClick={() => tool(mode === 'loop' ? 'move' : 'loop')}
          >
            <Repeat2 />
          </Icon>
          <Icon
            title={t('编排、锁定与标记', 'Arrangement, locks and markers')}
            data-testid="arrange"
            onClick={() => arrange(true)}
          >
            <ListMusic />
          </Icon>
          <span className="flex-fill" />
          <button
            className="scale-btn"
            title={t('切换小节与秒', 'Bars or seconds')}
            onClick={() => scale(!bars)}
          >
            {bars ? p.bpm + ' BPM' : t('秒', 'Sec')}
          </button>
          <Icon
            title={t('缩小', 'Zoom out')}
            onClick={() => zoomTo((z) => Math.max(0.5, z / 1.55))}
          >
            <ZoomOut />
          </Icon>
          <Icon
            title={t('放大', 'Zoom in')}
            onClick={() => zoomTo((z) => Math.min(1024, z * 1.55))}
          >
            <ZoomIn />
          </Icon>
        </div>
        {duet && (
          <div className="duet-tools">
            <div>
              <ArrowRightLeft />
              {t('接唱', 'Handoff')}
            </div>
            <label>
              {t('交叉淡化', 'Crossfade')}{' '}
              <input
                type="range"
                min="0"
                max="1000"
                value={fade}
                onChange={(e) => cross(+e.target.value)}
              />{' '}
              {fade} ms
            </label>
            <button className="soft" disabled={!selected || locked} onClick={() => divide(fade)}>
              {t('在此换声', 'Split here')}
            </button>
          </div>
        )}
      </div>
      {arranging && (
        <Arrange
          p={p}
          edit={edit}
          sel={sel}
          activate={activate}
          select={select}
          cursor={cursor}
          seek={seek}
          close={() => arrange(false)}
        />
      )}
      {(mode !== 'move' || p.loop) && (
        <div className="loop-notice">
          {mode === 'box'
            ? t('在时间线上拖出选框', 'Drag a selection across tracks')
            : mode === 'loop'
              ? t('拖动选定循环区', 'Drag across the timeline to loop')
              : p.region
                ? seconds(p.region.from).toFixed(3) +
                  ' — ' +
                  seconds(p.region.until).toFixed(3) +
                  ' s'
                : ''}
          <button
            className="text-btn"
            data-testid="end-loop"
            onClick={() => (mode !== 'move' ? tool('move') : edit((q) => (q.loop = false)))}
          >
            {mode !== 'move' ? t('取消', 'Cancel') : t('退出循环', 'Exit loop')}
          </button>
        </div>
      )}
      <div className="timeline-body">
        <div className="lane-heads">
          <div className="rule-title">
            {t('轨道', 'Tracks')} · {p.tracks.length}
          </div>
          {p.tracks.map(
            (lane, i) =>
              !lane.hidden && (
                <div
                  key={lane.id}
                  className={'lane-head ' + (active === lane.id ? 'active' : '')}
                  style={{ '--lane': colors[lane.color] } as CSSProperties}
                >
                  <button
                    className="track-title"
                    onClick={() => {
                      activate(lane.id)
                      select(lane.clips.length ? [lane.clips[0].id] : [])
                    }}
                  >
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    <b>
                      {lane.locked && <LockKeyhole size={12} />}
                      {lane.name}
                    </b>
                  </button>
                  <div className="lane-ops">
                    <button
                      title={t('静音', 'Mute')}
                      aria-label={t('静音', 'Mute') + ' ' + lane.name}
                      aria-pressed={lane.mute}
                      onClick={() => laneEdit(lane, (l) => (l.mute = !l.mute))}
                    >
                      M
                    </button>
                    <button
                      title={t('独听', 'Solo')}
                      aria-label={t('独听', 'Solo') + ' ' + lane.name}
                      aria-pressed={lane.solo}
                      onClick={() => laneEdit(lane, (l) => (l.solo = !l.solo))}
                    >
                      S
                    </button>
                    <input
                      type="range"
                      min="-72"
                      max="24"
                      disabled={!!lane.automation?.gain.length}
                      step=".5"
                      value={lane.gain}
                      aria-label={t('轨道增益', 'Track gain') + ' ' + (i + 1)}
                      onChange={(e) =>
                        edit((q) => (q.tracks[i].gain = +e.target.value), 'gain-' + i)
                      }
                    />
                  </div>
                </div>
              ),
          )}
          <button className="add-track" onClick={props.add}>
            <Plus />
            {t('导入音轨', 'Add audio')}
          </button>
          <button
            className="add-track empty-track"
            onClick={() => {
              const lane = newLane(
                t('空白轨', 'Empty track') + ' ' + (p.tracks.length + 1),
                'instrument',
                p.tracks.length,
              )
              edit((q) => q.tracks.push(lane))
              activate(lane.id)
              select([])
            }}
          >
            <Plus />
            {t('空白轨', 'Empty track')}
          </button>
        </div>
        <div className="arranger" ref={region} onScroll={(e) => scroll(e.currentTarget.scrollLeft)}>
          <div
            className="lanes"
            data-mode={mode}
            style={{ width: content, '--grid': step * zoom + 'px' } as CSSProperties}
            onPointerDown={gesture}
          >
            <div className="ruler" ref={ruler}>
              {ticks.map((s, i) => (
                <span key={i} style={{ left: s * zoom }}>
                  {label(s)}
                </span>
              ))}
            </div>
            {p.loop && p.region && (
              <div
                className="cycle-band"
                style={{
                  left: seconds(p.region.from) * zoom,
                  width: seconds(p.region.until - p.region.from) * zoom,
                }}
              />
            )}
            {p.markers
              .filter((m) => {
                const x = seconds(m.at) * zoom
                return x > view - 160 && x < view + size + 20
              })
              .map((m) => (
                <button
                  key={m.id}
                  className="marker-pin"
                  title={m.name}
                  style={{ left: Math.min(content - 22, seconds(m.at) * zoom) }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => seek(seconds(m.at))}
                >
                  <Flag size={11} />
                  {m.name}
                </button>
              ))}
            {rect && (
              <div
                className="selection-rect"
                style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
              />
            )}
            {visibleTracks.map((lane) => (
              <div
                key={lane.id}
                className={
                  'lane ' +
                  (lane.mute ? 'muted ' : '') +
                  (drag?.target === lane.id ? 'drop-here' : '')
                }
                style={{ '--lane': colors[lane.color] } as CSSProperties}
                data-lane={lane.id}
              >
                {lane.clips.map((c) => {
                  const copy = { ...c, locked: c.locked || lane.locked }
                  if (drag && sel.includes(c.id)) {
                    if (drag.edge && drag.id === c.id) trim(p, copy, drag.edge, drag.dx)
                    else if (!drag.edge) copy.at = Math.max(0, copy.at + drag.dx)
                  }
                  return (
                    <AudioClip
                      key={c.id}
                      p={p}
                      c={copy}
                      selected={sel.includes(c.id)}
                      voices={voices}
                      cache={cache}
                      store={store}
                      zoom={zoom}
                      view={view}
                      visible={size}
                      down={down}
                      focus={() => {
                        select([c.id])
                        activate(lane.id)
                        seek(seconds(c.at))
                      }}
                    />
                  )
                })}
              </div>
            ))}
            <Playhead region={region} zoom={zoom} width={size} />
          </div>
        </div>
      </div>
      {!p.tracks.length && (
        <button className="empty-cta" onClick={props.add}>
          <AudioLines />
          {t('导入第一条音轨', 'Import your first track')}
        </button>
      )}
      <div className="timeline-foot">
        <button className="mobile-only" onClick={props.library}>
          <PanelLeft />
          {t('声线', 'Voices')}
        </button>
        <button
          className="mobile-only multi-mode"
          aria-pressed={multiple}
          title={t('多选片段', 'Select multiple')}
          onClick={() => multiMode((v) => !v)}
        >
          <Layers3 />
          {multiple ? sel.length : t('多选', 'Multi')}
        </button>
        <span className="wide-only">
          {sel.length > 1
            ? sel.length + t(' 个片段', ' clips')
            : t(
                '拖动片段移动 · 拖动边缘裁剪 · Shift 多选',
                'Drag to move · Trim edges · Shift to select',
              )}
        </span>
        <span>
          <Elapsed /> / {secondsText(projectLength)}
        </span>
        <button className="mobile-only" onClick={props.inspector}>
          <SlidersHorizontal />
          {t('调音', 'Edit')}
        </button>
      </div>
    </section>
  )
}
