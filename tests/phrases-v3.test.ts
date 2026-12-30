import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {
  atPhrase,
  blankPhrase,
  representative,
  segments,
  setPhrase,
  suggestPitch,
} from '../src/timeline/phrases'
import {
  newProject,
  addSource,
  pitchPlan,
  inputOf,
  validateProject,
  change,
} from '../src/timeline/model'
import { persistTrack, loadTrack } from '../src/projects/store'
import { contour } from '../src/engine/analysis/contour'
import { monitorSource, renderTimeline } from '../src/engine/mix/render'
const nop = () => {}
const signal = (hz = 220, rate = 40000, len = 3.2) => ({
  rate,
  channels: [
    Float32Array.from(
      { length: Math.round(rate * len) },
      (_, i) => 0.18 * Math.sin((2 * Math.PI * i * hz) / rate),
    ),
  ],
})
const prepared = async () => {
  const s = await persistTrack(signal(), 'tone')
  const p = newProject()
  p.master.normalize = false
  p.master.limit = false
  const c = addSource(p, s)
  c.fadeIn = c.fadeOut = 0
  return { p, s, c }
}
test('Only sustained, confident source frames receive optional suggestions and preview priority', async () => {
  const { s, c } = await prepared()
  const f = contour(signal(224))
  f.confidence.fill(0.35, 20, 40)
  f.hz.fill(0, 54, 92)
  const candidates = segments(f, s, c, [2.4 * s.rate])
  assert(candidates.length >= 3)
  for (const row of candidates) {
    assert(row.confidence >= 0.8)
    const correction = suggestPitch(row)
    assert(Math.abs(correction.steps) < 0.5)
    assert(row.from >= s.rate * 0.8 || row.until <= s.rate * 0.4)
    assert(row.from >= s.rate * 1.84 || row.until <= s.rate * 1.08)
  }
  assert.throws(() => suggestPitch({ ...candidates[0], confidence: 0.45 }), /CONFIDENCE/)
  const point = representative(f, s, c, 0.9, 1)
  assert(point >= 1.84 && point <= 2.2)
  f.hz.fill(0)
  assert.equal(segments(f, s, c).length, 0)
  assert.equal(representative(f, s, c, 0.7, 1), 0.7)
})
test('Source edits survive trim boundaries and preserve vibrato phase across local recompute', async () => {
  const { p, s, c } = await prepared()
  setPhrase(c, { ...blankPhrase(0, 98000), steps: 1, amount: 0.6 })
  setPhrase(c, { ...blankPhrase(8000, 62000), vibrato: 0.45, rate: 4.3 })
  assert.equal(c.phrases!.length, 3)
  assert.equal(atPhrase(c.phrases, 62000)!.steps, 1)
  c.vibrato = 0.23
  const full = pitchPlan(c, s)!,
    mid = pitchPlan(c, s, 16000, 92000)!
  assert.equal(mid.length, 190)
  assert(mid.every((f, i) => Math.abs(f - full[i + 40]) < 1e-6))
  validateProject(p)
  assert.throws(() =>
    change(p, (q) => {
      q.tracks[0].clips[0].phrases![1].from = 0
    }),
  )
  assert.throws(() =>
    change(p, (q) => {
      q.tracks[0].clips[0].wet = 1.01
    }),
  )
  assert.throws(() =>
    change(p, (q) => {
      q.tracks[0].clips[0].phrases![1].rate = NaN
    }),
  )
})
test('Dry tuning changes the audio at native rate, shares monitor DSP, and invalidates the correct node', async () => {
  const { p, c } = await prepared()
  c.tuneDry = true
  c.controls.pitch = 5
  const result = await renderTimeline(p, {}, nop)
  const raw = await loadTrack(result.master)
  assert(Math.abs(contour(raw).median - 220 * 2 ** (5 / 12)) < 2)
  assert.equal(raw.channels[0].length, 128000)
  assert.equal((await monitorSource(p, nop)).id, result.master.id)
  const base = inputOf(c)
  setPhrase(c, { ...blankPhrase(30000, 80000), gain: -8 })
  assert.deepEqual(inputOf(c), base)
  const next = await renderTimeline(p, {}, nop)
  assert(next.graph.some((x) => x.stage === 'pitch' && x.hit))
  assert(next.graph.some((x) => x.stage === 'bus' && !x.hit))
  const test = (await loadTrack(next.master)).channels[0]
  const ratio =
    test.slice(40000, 60000).reduce((a, b) => a + b * b, 0) /
    raw.channels[0].slice(40000, 60000).reduce((a, b) => a + b * b, 0)
  assert(Math.abs(10 * Math.log10(ratio) + 8) < 0.002)
  setPhrase(c, { ...blankPhrase(30000, 80000), steps: -3, amount: 1 })
  const tuned = await renderTimeline(p, {}, nop)
  assert(tuned.graph.some((x) => x.stage === 'pitch' && !x.hit))
  const f = contour(await loadTrack(tuned.master)).hz
  assert(Math.abs(f[61] - 220 * 2 ** (2 / 12)) < 2)
})
test('A wet/dry mix converts the dry clock exactly and leaves native stems untouched', async () => {
  const { p, c, s } = await prepared()
  c.voice = 'own'
  const v = await persistTrack(signal(340, 48000), 'rendered', 'vocal')
  const parts = { [c.id]: { key: 'k', revision: '1', parameters: {}, voice: 'own', vocal: v } }
  const waves = []
  for (const wet of [0, 0.25, 1]) {
    c.wet = wet
    const result = await renderTimeline(p, parts, nop)
    assert.equal(result.master.rate, 48000)
    waves.push((await loadTrack(result.master)).channels[0])
  }
  assert(Math.abs(contour({ rate: 48000, channels: [waves[0]] }).median - 220) < 1)
  assert(waves[1].every((x, i) => Math.abs(x - 0.75 * waves[0][i] - 0.25 * waves[2][i]) < 1e-6))
  assert.deepEqual(waves[2], (await loadTrack(v)).channels[0])
  assert.deepEqual((await loadTrack(s)).channels, signal().channels)
})
