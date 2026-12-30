import {
  allClips,
  duplicate,
  endTick,
  newLane,
  seconds,
  sourceOf,
  tick,
  uid,
  type Clip,
  type Project,
} from './model'
export type Part = { voice: string; delay: number; interval: number; gain: number; pan: number }
export function stack(p: Project, id: string, parts: Part[], title: string) {
  const lead = allClips(p).find((x) => x.id === id)
  if (!lead || !parts.length || parts.length > 3 || p.tracks.length + parts.length > 128)
    throw Error('STACK SIZE')
  const base = lead.controls.pitch ?? 0
  return parts.map((part, i) => {
    if (lead.mode === 'song' && (!part.voice || part.voice.startsWith('aurora-')))
      throw Error('ISOLATE VOCAL')
    if (Math.abs(base + part.interval) > 24 || lead.at + tick(part.delay / 1000) < 0)
      throw Error('HARMONY RANGE')
    const lane = newLane(
      title + ' ' + (i + 1),
      part.interval ? 'harmony' : 'double',
      p.tracks.length,
    )
    p.tracks.push(lane)
    lane.pan = part.pan
    lane.gain = part.gain
    const clip = duplicate(p, id, lane.id)
    delete clip.locked
    clip.at += tick(part.delay / 1000)
    clip.includeBacking = false
    if (clip.voice !== part.voice) delete clip.binding
    clip.voice = part.voice
    clip.controls.pitch = base + part.interval
    if (!clip.voice) clip.tuneDry = true
    return { lane: lane.id, clip: clip.id }
  })
}
export function sourceTime(p: Project, c: Clip, sample: number) {
  return c.at + tick((sample - c.from) / sourceOf(p, c).rate / c.speed)
}
export function align(
  p: Project,
  id: string,
  sample: number,
  destination: number,
  elastic: boolean,
) {
  const lane = p.tracks.find((t) => t.clips.some((c) => c.id === id))
  const c = lane?.clips.find((c) => c.id === id)
  if (!lane || !c || sample < c.from || sample >= c.until) throw Error('SELECT CLIP')
  if (lane.locked || c.locked) throw Error('CLIP LOCKED')
  if (!elastic) {
    const at = c.at + destination - sourceTime(p, c, sample)
    if (at < 0) throw Error('ALIGN RANGE')
    c.at = at
    return
  }
  // Elastic anchor keeps both outer boundaries and the exact transient sample.
  const end = endTick(p, c),
    s = sourceOf(p, c)
  const left = (sample - c.from) / s.rate / seconds(destination - c.at)
  const right = (c.until - sample) / s.rate / seconds(end - destination)
  if (
    ![left, right].every((v) => v >= 0.5 && v <= 2) ||
    Math.min(destination - c.at, end - destination) < tick(0.04)
  )
    throw Error('ALIGN RANGE')
  const after = {
    ...structuredClone(c),
    id: uid(),
    from: sample,
    at: destination,
    speed: right,
    fadeIn: 2,
  }
  c.until = sample
  c.speed = left
  c.fadeOut = 2
  lane.clips.splice(lane.clips.indexOf(c) + 1, 0, after)
  return after.id
}
