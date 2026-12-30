import type { Settings, Scene } from '../contracts/engine'
import { clamp } from '../engine/dsp'
import { atPhrase, shiftPhrase, type Phrase } from './phrases'
// Common integer clock for native 32/40/44.1/48/88.2/96/192 kHz sources.
// A clip's source trim is always in the original source's samples.
export const ticks = 141120000
export const tick = (s: number) => Math.round(s * ticks)
export const seconds = (t: number) => t / ticks
export const uid = () => crypto.randomUUID() as string
export const audioRoles = [
  'lead',
  'backing',
  'harmony',
  'double',
  'narration',
  'instrument',
  'effect',
] as const
export type Role = (typeof audioRoles)[number]
export type Effect =
  'lp' | 'hp' | 'eq' | 'deess' | 'compress' | 'gate' | 'saturate' | 'reverb' | 'delay'
export type FX = {
  lp?: number
  hp: number
  eqHz: number
  eqDb: number
  eqQ: number
  deess: number
  compress: number
  gate: number
  saturate: number
  reverb: number
  delay: number
  delayMs: number
  on: Effect[]
  bypass: boolean
}
export const defaultsFX = (): FX => ({
  lp: 16500,
  hp: 78,
  eqHz: 2200,
  eqDb: 1.5,
  eqQ: 0.85,
  deess: 0.38,
  compress: -19,
  gate: -52,
  saturate: 0.16,
  reverb: 0.12,
  delay: 0.14,
  delayMs: 260,
  on: [],
  bypass: false,
})
export type Point = { sample: number; steps: number }
export type Source = {
  id: string
  name: string
  rate: number
  length: number
  channels: number
  kind: 'input' | 'vocal' | 'backing' | 'mix' | 'recording' | 'tts' | 'signal'
  created: number
}
export type Clip = {
  id: string
  source: string
  name: string
  at: number
  from: number
  until: number
  locked?: boolean
  voice: string
  binding?: string
  mode: 'voice' | 'song'
  scene: Scene
  controls: Partial<Settings>
  curve: Point[]
  vibrato: number
  vibratoRate?: number
  phrases?: Phrase[]
  wet?: number
  tuneDry?: boolean
  speed: number
  gain: number
  fadeIn: number
  fadeOut: number
  backingDb: number
  includeBacking: boolean
}
export type Lane = {
  id: string
  name: string
  role: Role
  color: number
  gain: number
  pan: number
  mute: boolean
  solo: boolean
  hidden?: boolean
  locked?: boolean
  automation?: { gain: AutomationPoint[]; pan: AutomationPoint[] }
  send: number
  group: string
  fx: FX
  clips: Clip[]
}
export type ChannelGroup = { id: string; name: string; gain: number; mute: boolean }
export type Marker = { id: string; at: number; name: string }
export type AutomationPoint = { at: number; value: number }
export type Region = { from: number; until: number }
export type ProjectV3 = {
  version: 3
  migratedFrom?: string
  markers: Marker[]
  region?: Region
  loop?: boolean
  id: string
  title: string
  created: number
  updated: number
  bpm: number
  meter: number
  snap: boolean
  sources: Source[]
  tracks: Lane[]
  groups: ChannelGroup[]
  master: {
    ceiling?: number
    normalize: boolean
    target: number
    limit: boolean
    fx: FX
    rate: number
  }
}
export type Project = ProjectV3
export type NativeResult = {
  provider?: string
  key: string
  vocal: Source
  backing?: Source
  parameters: Record<string, Settings>
  voice: string
  revision: string
}
export type Meter = {
  peak: number
  truePeak: number
  clips: number
  lufs: number
  spectrum: number[]
  correlation?: number
  width?: number
}
export type Bounce = {
  graph?: import('../jobs/renderGraph').GraphLog[]
  projectKey: string
  master: Source
  raw: NativeResult[]
  stems: Source[]
  meter: Meter
  seconds: number
  cached: number
  created: number
}
export type Session = { project: Project; bounce?: Bounce }
export const colors = ['#6958e7', '#109f97', '#d87943', '#d6568d', '#397bd9', '#9e64c9', '#79a248']
export const newProject = (title = ''): Project => ({
  version: 3,
  markers: [],
  id: uid(),
  title,
  created: Date.now(),
  updated: Date.now(),
  bpm: 120,
  meter: 4,
  snap: false,
  sources: [],
  tracks: [],
  groups: [],
  master: { ceiling: -1.05, normalize: true, target: -16, limit: true, fx: defaultsFX(), rate: 0 },
})
export const newLane = (name: string, role: Role = 'lead', color = 0): Lane => ({
  id: uid(),
  name,
  role,
  color: color % colors.length,
  gain: 0,
  pan: 0,
  mute: false,
  solo: false,
  group: '',
  send: 0,
  clips: [],
  fx: defaultsFX(),
})
export const newClip = (s: Source, voice = '', at = 0): Clip => ({
  id: uid(),
  source: s.id,
  name: s.name,
  at,
  from: 0,
  until: s.length,
  voice,
  mode: 'voice',
  scene: 'natural',
  controls: {},
  curve: [],
  vibrato: 0,
  speed: 1,
  gain: 0,
  fadeIn: 0,
  fadeOut: 0,
  backingDb: 0,
  includeBacking: true,
})
export const sourceOf = (p: Project, c: Clip) => {
  const s = p.sources.find((x) => x.id === c.source)
  if (!s) throw Error('PROJECT SOURCE')
  return s
}
export function addSource(p: Project, s: Source, role: Role = 'lead', voice = '', at = 0) {
  if (!p.sources.some((x) => x.id === s.id)) p.sources.push(s)
  if (!p.title) p.title = s.name.replace(/\.[^/.]+$/, '').slice(0, 80)
  const lane = newLane(s.name, role, p.tracks.length)
  const clip = newClip(s, voice, at)
  lane.clips.push(clip)
  p.tracks.push(lane)
  return clip
}
export function allClips(p: Project) {
  return p.tracks.flatMap((t) => t.clips)
}
export const endTick = (p: Project, c: Clip) => c.at + durationTick(p, c)
export const durationTick = (p: Project, c: Clip) =>
  tick((c.until - c.from) / sourceOf(p, c).rate / c.speed)
export function lengthSeconds(p: Project) {
  return seconds(allClips(p).reduce((v, c) => Math.max(v, endTick(p, c)), 0))
}
export function snapAt(p: Project, t: number, enabled = p.snap) {
  const step = (60 * ticks) / p.bpm / 4
  return Math.max(0, Math.round(enabled ? Math.round(t / step) * step : t))
}
export function split(p: Project, id: string, at: number, overlapMs = 0) {
  const lane = p.tracks.find((t) => t.clips.some((c) => c.id === id))
  if (!lane) throw Error('SELECT CLIP')
  const c = lane.clips.find((c) => c.id === id)!,
    s = sourceOf(p, c)
  const i = c.from + Math.round(seconds(at - c.at) * s.rate * c.speed)
  if (i <= c.from || i >= c.until) throw Error('SPLIT RANGE')
  const half = Math.min(
    i - c.from - 1,
    c.until - i - 1,
    Math.round((overlapMs / 2000) * s.rate * c.speed),
  )
  const start = i - half,
    fade = (2000 * half) / s.rate / c.speed
  const second: Clip = {
    ...structuredClone(c),
    id: uid(),
    from: start,
    at: c.at + tick((start - c.from) / s.rate / c.speed),
    fadeIn: fade,
  }
  c.until = i + half
  c.fadeOut = fade
  lane.clips.splice(lane.clips.indexOf(c) + 1, 0, second)
  return second
}
export function duplicate(p: Project, id: string, toLane?: string) {
  const lane = p.tracks.find((t) => t.clips.some((c) => c.id === id))!
  const c = lane.clips.find((c) => c.id === id)!
  const clone = { ...structuredClone(c), id: uid(), at: toLane ? c.at : endTick(p, c) }
  const target = p.tracks.find((t) => t.id === toLane) ?? lane
  target.clips.push(clone)
  return clone
}
export function trim(p: Project, c: Clip, edge: 'start' | 'end', amount: number) {
  const source = sourceOf(p, c)
  const frames = Math.round(seconds(amount) * source.rate * c.speed)
  if (edge === 'start') {
    const from = clamp(
      c.from + frames,
      Math.max(0, c.from - Math.floor(seconds(c.at) * source.rate * c.speed)),
      c.until - 1,
    )
    c.at = Math.max(0, c.at + tick((from - c.from) / source.rate / c.speed))
    c.from = from
  } else c.until = clamp(c.until + frames, c.from + 1, source.length)
}
export function audible(p: Project) {
  const solos = p.tracks.some((t) => t.solo)
  return p.tracks.filter(
    (t) =>
      !t.mute &&
      (!solos || t.solo) &&
      !p.groups.find((g) => g.id === t.group)?.mute &&
      t.clips.length,
  )
}
export function pitchOffset(points: Point[], sample: number) {
  if (!points.length) return 0
  let lo = 0,
    hi = points.length
  while (lo < hi) {
    const m = (lo + hi) >> 1
    if (points[m].sample <= sample) lo = m + 1
    else hi = m
  }
  const a = points[lo - 1],
    b = points[lo]
  if (!a) return b.steps
  if (!b) return a.steps
  return a.steps + ((b.steps - a.steps) * (sample - a.sample)) / (b.sample - a.sample)
}
export function pitchPlan(c: Clip, s: Source, from = c.from, until = c.until) {
  if (!c.curve.length && !c.vibrato && !c.phrases?.some((v) => v.steps * v.amount || v.vibrato))
    return
  const count = Math.ceil(((until - from) / s.rate) * 100)
  return Float32Array.from({ length: count }, (_, i) => {
    const sample = from + (i * s.rate) / 100,
      t = (sample - c.from) / s.rate,
      note = atPhrase(c.phrases, sample)
    return clamp(
      pitchOffset(c.curve, sample) +
        c.vibrato * Math.sin(t * 2 * Math.PI * (c.vibratoRate ?? 5.3)) +
        (note ? shiftPhrase(note, sample, s.rate) : 0),
      -12,
      12,
    )
  })
}
export const inputOf = (c: Clip) => ({
  source: c.source,
  from: c.from,
  until: c.until,
  voice: c.voice,
  mode: c.mode,
  scene: c.scene,
  controls: c.controls,
  curve: c.curve,
  vibrato: c.vibrato,
  vibratoRate: c.vibratoRate,
  // Expression is a mix-stage operation. A level edit must not trigger inference.
  phrases: (c.phrases ?? [])
    .filter((x) => x.steps * x.amount || x.vibrato)
    .map(({ gain, ...note }) => note),
})
export function soundOf(p: Project) {
  const { tracks, groups, master } = p
  // No dates, project titles or waveform display state participate in a render.
  return {
    tracks: tracks.map(({ clips, name, color, hidden, locked, ...t }) => ({
      ...t,
      clips: clips.map(({ name, locked, ...c }) => c),
    })),
    groups: groups.map(({ name, ...g }) => g),
    master,
  }
}
export function revision(p: Project) {
  return JSON.stringify(soundOf(p))
}
export function restored(p: Project): Project {
  return {
    ...structuredClone(p),
    id: uid(),
    created: Date.now(),
    updated: Date.now(),
    title: p.title.slice(0, 90) + ' · 副本',
  }
}
export function change(p: Project, mutate: (draft: Project) => void) {
  const q = structuredClone(p)
  mutate(q)
  q.updated = Math.max(Date.now(), p.updated + 1)
  if (q.region) {
    q.region.until = Math.min(q.region.until, tick(lengthSeconds(q)))
    if (q.region.until <= q.region.from) {
      delete q.region
      q.loop = false
    }
  }
  for (const lane of p.tracks) {
    const to = q.tracks.find((l) => l.id === lane.id)
    if (lane.locked && (!to || JSON.stringify(lane.clips) !== JSON.stringify(to.clips)))
      throw Error('TRACK LOCKED')
    for (const c of lane.clips)
      if (c.locked) {
        const next = to?.clips.find((el) => el.id === c.id)
        if (
          !next ||
          JSON.stringify({ ...c, locked: false }) !== JSON.stringify({ ...next, locked: false })
        )
          throw Error('CLIP LOCKED')
      }
  }
  const old = new Map(allClips(p).map((c) => [c.id, c]))
  for (const c of allClips(q)) {
    const before = old.get(c.id)
    if (before && (c.mode !== before.mode || c.voice !== before.voice)) delete c.binding
  }
  validateProject(q)
  return q
}
function demand(ok: unknown, code = 'PROJECT FORMAT'): asserts ok {
  if (!ok) throw Error(code)
}
const finite = (n: unknown, min: number, max: number) =>
  typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max
const integer = (n: unknown, min: number, max: number) =>
  Number.isSafeInteger(n) && finite(n, min, max)
const text = (s: unknown, max = 180) =>
  typeof s === 'string' && s.length <= max && !/[\x00-\x08\x0b-\x1f]/.test(s)
const key = (id: string) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,90}$/.test(id)
export function validSource(s: Source) {
  demand(
    s &&
      typeof s.id === 'string' &&
      /^[a-f0-9]{64}$/.test(s.id) &&
      text(s.name, 260) &&
      integer(s.rate, 8000, 192000) &&
      integer(s.channels, 1, 2) &&
      integer(s.length, 1, 192000000) &&
      s.length * s.channels <= 192000000 &&
      ['input', 'vocal', 'backing', 'mix', 'recording', 'tts', 'signal'].includes(s.kind) &&
      finite(s.created, 0, 1e15),
    'PROJECT SOURCE',
  )
}
function checkFx(fx: FX) {
  demand(
    fx &&
      Array.isArray(fx.on) &&
      fx.on.length <= 9 &&
      new Set(fx.on).size === fx.on.length &&
      fx.on.every((e) =>
        ['hp', 'lp', 'eq', 'deess', 'compress', 'gate', 'saturate', 'reverb', 'delay'].includes(e),
      ) &&
      typeof fx.bypass === 'boolean',
    'PROJECT FX',
  )
  demand(
    (fx.lp === undefined || finite(fx.lp, 500, 22000)) &&
      finite(fx.hp, 20, 1500) &&
      finite(fx.eqHz, 50, 20000) &&
      finite(fx.eqDb, -18, 18) &&
      finite(fx.eqQ, 0.1, 16) &&
      finite(fx.deess, 0, 1) &&
      finite(fx.compress, -60, 0) &&
      finite(fx.gate, -96, -10) &&
      finite(fx.saturate, 0, 1) &&
      finite(fx.reverb, 0, 1) &&
      finite(fx.delay, 0, 1) &&
      finite(fx.delayMs, 10, 2000),
    'PROJECT FX',
  )
}
export function validateProject(p: Project) {
  demand(
    p &&
      p.version === 3 &&
      key(p.id) &&
      text(p.title, 100) &&
      finite(p.created, 0, 1e15) &&
      finite(p.updated, 0, 1e15) &&
      typeof p.snap === 'boolean' &&
      finite(p.bpm, 30, 300) &&
      integer(p.meter, 1, 16),
  )
  demand(
    Array.isArray(p.sources) &&
      p.sources.length <= 512 &&
      Array.isArray(p.tracks) &&
      p.tracks.length <= 128 &&
      Array.isArray(p.groups) &&
      p.groups.length <= 128,
  )
  demand(
    p.master &&
      typeof p.master.normalize === 'boolean' &&
      typeof p.master.limit === 'boolean' &&
      finite(p.master.target, -36, -8) &&
      [0, 32000, 40000, 44100, 48000, 88200, 96000, 192000].includes(p.master.rate),
  )
  checkFx(p.master.fx)
  const ids = new Set<string>()
  function unique(id: string) {
    demand(key(id) && !ids.has(id))
    ids.add(id)
  }
  demand(
    Array.isArray(p.markers) &&
      p.markers.length <= 2048 &&
      (p.migratedFrom === undefined || key(p.migratedFrom)),
  )
  for (const m of p.markers) {
    unique(m.id)
    demand(integer(m.at, 0, 14400 * ticks) && text(m.name, 100))
  }
  if (p.region !== undefined)
    demand(
      p.region &&
        integer(p.region.from, 0, 14400 * ticks) &&
        integer(p.region.until, p.region.from + 1, 14400 * ticks),
    )
  demand(p.loop === undefined || typeof p.loop === 'boolean')
  demand(p.master.ceiling === undefined || finite(p.master.ceiling, -12, 0))
  for (const s of p.sources) {
    validSource(s)
    unique(s.id)
  }
  for (const g of p.groups) {
    unique(g.id)
    demand(text(g.name) && finite(g.gain, -72, 24) && typeof g.mute === 'boolean')
  }
  let clips = 0
  for (const t of p.tracks) {
    unique(t.id)
    checkFx(t.fx)
    demand(
      (t.hidden === undefined || typeof t.hidden === 'boolean') &&
        (t.locked === undefined || typeof t.locked === 'boolean'),
    )
    if (t.automation !== undefined) {
      for (const prop of ['gain', 'pan'] as const) {
        const a = t.automation?.[prop]
        const range = prop === 'gain' ? [-72, 24] : [-1, 1]
        demand(
          Array.isArray(a) &&
            a.length <= 8192 &&
            a.every(
              (pt, i) =>
                integer(pt.at, 0, 14400 * ticks) &&
                finite(pt.value, range[0], range[1]) &&
                (!i || pt.at > a[i - 1].at),
            ),
        )
      }
    }
    demand(
      text(t.name, 260) &&
        audioRoles.includes(t.role) &&
        integer(t.color, 0, 6) &&
        finite(t.gain, -72, 24) &&
        finite(t.pan, -1, 1) &&
        finite(t.send, 0, 1) &&
        typeof t.mute === 'boolean' &&
        typeof t.solo === 'boolean' &&
        (t.group === '' || p.groups.some((g) => g.id === t.group)),
    )
    demand(Array.isArray(t.clips) && (clips += t.clips.length) <= 4096)
    for (const c of t.clips) {
      unique(c.id)
      demand(c.locked === undefined || typeof c.locked === 'boolean')
      const s = sourceOf(p, c)
      demand(
        text(c.name, 260) &&
          integer(c.at, 0, 14400 * ticks) &&
          integer(c.from, 0, s.length - 1) &&
          integer(c.until, c.from + 1, s.length) &&
          finite(c.speed, 0.5, 2) &&
          finite(c.fadeIn, 0, 30000) &&
          finite(c.fadeOut, 0, 30000) &&
          finite(c.gain, -72, 24) &&
          finite(c.backingDb, -72, 24) &&
          typeof c.includeBacking === 'boolean',
      )
      demand(!c.binding || text(c.binding, 2600), 'PROJECT BINDING')
      demand(
        text(c.voice) &&
          /^[A-Za-z0-9_.-]*$/.test(c.voice) &&
          ['voice', 'song'].includes(c.mode) &&
          ['natural', 'smooth', 'song', 'subtle'].includes(c.scene) &&
          finite(c.vibrato, 0, 2),
      )
      demand(c.vibratoRate === undefined || finite(c.vibratoRate, 2, 10))
      demand(c.tuneDry === undefined || typeof c.tuneDry === 'boolean')
      demand(c.wet === undefined || finite(c.wet, 0, 1))
      if (c.phrases !== undefined) {
        demand(Array.isArray(c.phrases) && c.phrases.length <= 4096)
        for (const [i, z] of c.phrases.entries()) {
          demand(
            integer(z.from, i ? c.phrases[i - 1].until : 0, s.length - 1) &&
              integer(z.until, z.from + 1, s.length) &&
              finite(z.steps, -12, 12) &&
              finite(z.amount, 0, 1) &&
              finite(z.slide, 0, 500) &&
              finite(z.vibrato, 0, 2) &&
              finite(z.rate, 2, 10) &&
              finite(z.gain, -18, 12),
          )
        }
      }
      demand(c.controls && typeof c.controls === 'object' && !Array.isArray(c.controls))
      for (const [k, v] of Object.entries(c.controls)) {
        demand(
          [
            'pitch',
            'indexRate',
            'protect',
            'rmsMixRate',
            'filterRadius',
            'registerAdaptation',
            'registerPitch',
          ].includes(k) &&
            finite(
              v,
              k === 'pitch' ? -24 : 0,
              k === 'pitch' ? 24 : k === 'filterRadius' ? 7 : k === 'protect' ? 0.5 : 1,
            ),
        )
      }
      demand(
        Array.isArray(c.curve) &&
          c.curve.length <= 4096 &&
          c.curve.every(
            (v, i) =>
              integer(v.sample, 0, s.length) &&
              finite(v.steps, -12, 12) &&
              (!i || c.curve[i - 1].sample < v.sample),
          ),
      )
    }
  }
  demand(lengthSeconds(p) <= 14400, 'PROJECT LENGTH')
  return p
}
