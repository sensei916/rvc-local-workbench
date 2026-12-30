import { clamp } from '../engine/dsp'
import type { Contour } from '../engine/analysis/contour'
import type { Clip, Source } from './model'

// All note edits live in source samples. A trim hides data but never deletes it.
export type Phrase = {
  from: number
  until: number
  steps: number
  amount: number
  slide: number
  vibrato: number
  rate: number
  gain: number
}
export type Candidate = { from: number; until: number; hz: number; confidence: number }
export const blankPhrase = (from: number, until: number): Phrase => ({
  from,
  until,
  steps: 0,
  amount: 1,
  slide: 35,
  vibrato: 0,
  rate: 5.3,
  gain: 0,
})
export const midi = (hz: number) => 69 + 12 * Math.log2(hz / 440)
export const nearest = (hz: number) => Math.round(midi(hz)) - midi(hz)
export const frequency = (semitone: number) => 440 * 2 ** ((semitone - 69) / 12)

export function segments(
  p: Contour,
  s: Source,
  c: Pick<Clip, 'from' | 'until'>,
  attacks: number[] = [],
  threshold = 0.8,
) {
  const out: Candidate[] = []
  const hop = p.hop * s.rate
  let start = -1,
    attack = 0,
    base = 0
  function emit(i: number) {
    if (start < 0) return
    const from = Math.max(c.from, Math.round(start * hop)),
      until = Math.min(c.until, Math.round(i * hop))
    if (until - from >= s.rate * 0.075) {
      const v = p.hz.slice(start, i).sort()
      let sum = 0
      for (let j = start; j < i; j++) sum += p.confidence[j]
      out.push({ from, until, hz: v[v.length >> 1], confidence: sum / (i - start) })
    }
    start = -1
  }
  const stop = Math.min(p.hz.length, Math.ceil(c.until / hop))
  for (let i = Math.floor(c.from / hop); i < stop; i++) {
    const hz = p.hz[i]
    if (!hz || p.confidence[i] < threshold) {
      emit(i)
      continue
    }
    let onset = false
    while (attack < attacks.length && attacks[attack] < (i + 1) * hop) {
      if (attacks[attack] >= i * hop) onset = true
      attack++
    }
    const value = midi(hz)
    // Require two agreeing frames for a pitch break. No quantization here.
    if (
      start >= 0 &&
      ((onset && (i - start) * p.hop > 0.09) ||
        (Math.abs(value - base) > 1.15 &&
          p.hz[i + 1] > 0 &&
          Math.abs(midi(p.hz[i + 1]) - value) < 0.6))
    )
      emit(i)
    if (start < 0) {
      start = i
      base = value
    } else base += 0.16 * (value - base)
  }
  emit(stop)
  return out
}
export function suggestPitch(candidate: Candidate, amount = 0.62, range = 1) {
  if (candidate.confidence < 0.8 || !Number.isFinite(candidate.hz) || candidate.hz <= 0)
    throw Error('PITCH CONFIDENCE')
  return {
    ...blankPhrase(candidate.from, candidate.until),
    steps: clamp(nearest(candidate.hz), -range, range),
    amount,
  }
}
export function setPhrase(c: Clip, change: Phrase) {
  const list: Phrase[] = []
  for (const old of c.phrases ?? []) {
    if (old.until <= change.from || old.from >= change.until) list.push(old)
    else {
      if (old.from < change.from) list.push({ ...old, until: change.from })
      if (old.until > change.until) list.push({ ...old, from: change.until })
    }
  }
  list.push(change)
  c.phrases = list.sort((a, b) => a.from - b.from)
}
export function atPhrase(phrases: Phrase[] | undefined, sample: number) {
  if (!phrases?.length) return
  let lo = 0,
    hi = phrases.length
  while (lo < hi) {
    const m = (lo + hi) >> 1
    if (phrases[m].until <= sample) lo = m + 1
    else hi = m
  }
  const point = phrases[lo]
  if (point && sample >= point.from) return point
}
function edge(note: Phrase, sample: number, ms: number, rate: number) {
  const span = Math.min((note.until - note.from) / 2, ms * 0.001 * rate)
  const z = span > 0 ? clamp(Math.min(sample - note.from, note.until - sample) / span) : 1
  return z * z * (3 - 2 * z)
}
export function shiftPhrase(note: Phrase, sample: number, rate: number) {
  const t = (sample - note.from) / rate
  return (
    edge(note, sample, note.slide, rate) *
    (note.steps * note.amount + note.vibrato * Math.sin(t * 2 * Math.PI * note.rate))
  )
}
export function expression(notes: Phrase[], sample: number, rate: number) {
  const note = atPhrase(notes, sample)
  return note?.gain ? note.gain * edge(note, sample, 8, rate) : 0
}
// Pick the window with the most reliable voiced frames, then fall back to
// the measured loud window for unpitched material. Limit to the current trim.
export function representative(
  p: Contour,
  s: Source,
  c: Pick<Clip, 'from' | 'until'>,
  fallback = 0,
  seconds = 10,
) {
  const a = c.from / s.rate,
    b = c.until / s.rate,
    d = Math.min(seconds, b - a)
  const start = Math.ceil(a / p.hop),
    stop = Math.min(p.hz.length, Math.floor(b / p.hop)),
    n = Math.round(d / p.hop)
  const score = (i: number) => (p.hz[i] > 0 && p.confidence[i] >= 0.7 ? p.confidence[i] : 0)
  let total = 0,
    best = 0,
    pos = fallback
  for (let i = start; i < stop; i++) {
    total += score(i)
    if (i - start >= n) total -= score(i - n)
    if (i - start + 1 >= n && total > best + 0.01) {
      pos = (i + 1 - n) * p.hop
      best = total
    }
  }
  return clamp(pos, a, Math.max(a, b - d))
}
