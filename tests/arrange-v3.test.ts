import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addSource,
  change,
  endTick,
  newProject,
  tick,
  validateProject,
  type Source,
} from '../src/timeline/model'
import { align, stack, sourceTime } from '../src/timeline/composition'
function project() {
  const s: Source = {
    id: 'f'.repeat(64),
    name: 'Reference',
    channels: 1,
    rate: 44100,
    length: 176400,
    kind: 'input',
    created: 14,
  }
  const p = newProject(),
    c = addSource(p, s)
  c.at = tick(0.7)
  return { p, c, s }
}
test('Elastic alignment moves the exact source transient, preserves endpoints and rejects forbidden stretch', () => {
  const { p, c, s } = project(),
    at = c.at,
    end = endTick(p, c),
    frame = s.rate * 2
  assert.equal(sourceTime(p, c, frame), tick(2.7))
  const q = change(p, (d) => {
    align(d, c.id, frame, tick(3.3), true)
  })
  const [a, b] = q.tracks[0].clips
  assert.equal(a.at, at)
  assert.equal(endTick(q, a), b.at)
  assert.equal(a.until, b.from)
  assert.equal(b.from, frame)
  assert.equal(b.at, tick(3.3))
  assert.equal(endTick(q, b), end)
  assert.throws(() => align(p, c.id, frame, tick(4.55), true), /ALIGN RANGE/)
  align(p, c.id, frame, tick(3.05), false)
  assert.equal(c.at, tick(1.05))
  c.locked = true
  assert.throws(() => align(p, c.id, frame, tick(3.1), false), /LOCKED/)
  validateProject(p)
})
test('Harmony takes explicit user intervals and copies clip edits without sharing mutable state', () => {
  const { p, c } = project()
  c.voice = 'licensed'
  c.binding = 'revision'
  c.controls.pitch = 2
  const part = { voice: 'aurora-lumen', delay: -8, interval: -5, gain: -8, pan: 0.4 }
  const slots = stack(p, c.id, [part, { ...part, voice: '', interval: 1 }], 'Part')
  assert.equal(slots.length, 2)
  const a = p.tracks[1].clips[0],
    b = p.tracks[2].clips[0]
  assert.equal(a.at, tick(0.692))
  assert.equal(a.controls.pitch, -3)
  assert.equal(b.controls.pitch, 3)
  assert(b.tuneDry)
  assert.equal(a.includeBacking, false)
  assert.equal(a.binding, undefined)
  assert.equal(c.controls.pitch, 2)
  validateProject(p)
  c.mode = 'song'
  assert.throws(() => stack(p, c.id, [part], 'No'), /ISOLATE VOCAL/)
  assert.equal(p.tracks.length, 3)
})
test('Shrinking a project cannot strand its loop or mutate locked tracks', () => {
  const { p, c } = project()
  p.loop = true
  p.region = { from: tick(3), until: tick(4.7) }
  c.locked = true
  assert.throws(
    () =>
      change(p, (q) => {
        q.tracks[0].clips = []
      }),
    /CLIP LOCKED/,
  )
  c.locked = false
  const q = change(p, (d) => {
    d.tracks[0].clips[0].until = 44100
  })
  assert.equal(q.loop, false)
  assert.equal(q.region, undefined)
  assert.equal(p.loop, true)
})
