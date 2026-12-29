import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {
  addSource,
  newProject,
  change,
  lengthSeconds,
  tick,
  trim,
  split,
  duplicate,
  allClips,
  pitchPlan,
  revision,
  validateProject,
} from '../src/timeline/model'
import {
  digest,
  persistTrack,
  loadTrack,
  save,
  lastSession,
  getSnapshots,
  clearFeatures,
  cachePut,
  cacheGet,
  signalHash,
} from '../src/projects/store'
import { exportProject, importProject, stemPack } from '../src/projects/archive'
import { renderTimeline } from '../src/engine/mix/render'
import { wav, readNative } from '../src/engine/mix/wave'
import { effects, stretch, measure } from '../src/engine/mix/effects'
import { checkedZip } from '../src/engine/assets/zip'
import { sha } from '../src/engine/assets/download'
const signal = (rate = 40000, duration = 1, f = 220) => ({
  rate,
  channels: [
    Float32Array.from(
      { length: Math.round(rate * duration) },
      (_, i) => 0.12 * Math.sin((2 * Math.PI * f * i) / rate),
    ),
  ],
})
test('immutable sample trims, snap-safe split, overlap, automation, project validation', async () => {
  const s = await persistTrack(signal(), 'input.wav'),
    p = newProject('verification')
  const a = addSource(p, s)
  const q = change(p, (d) => {
    const b = split(d, a.id, tick(0.55), 100)
    assert.equal(b.from, 20000)
    assert.equal(d.tracks[0].clips[0].until, 24000)
    trim(d, b, 'end', tick(-0.2))
    assert.equal(b.until, 32000)
    b.curve = [
      { sample: 20000, steps: 0 },
      { sample: 32000, steps: 3 },
    ]
    assert(Math.abs(pitchPlan(b, s)![15] - 1.5) < 1e-5)
  })
  assert.equal(a.until, 40000)
  assert.equal(lengthSeconds(q), 0.8)
  assert.throws(
    () =>
      change(p, (x) => {
        x.tracks[0].clips[0].at = -1
      }),
    /PROJECT/,
  )
  assert.throws(
    () =>
      change(p, (x) => {
        x.tracks[0].gain = Infinity
      }),
    /PROJECT/,
  )
  assert.equal(duplicate(q, a.id).at, tick(0.6))
  assert.equal(allClips(q).length, 3)
  assert.deepEqual((await loadTrack(s)).channels[0], signal().channels[0])
})
test('unchanged source stays sample-identical across crossfade, stereo mix and backup restore', async () => {
  const a = signal(40000, 1.09),
    s = await persistTrack(a, 'field.wav'),
    p = newProject('roundtrip')
  const c = addSource(p, s)
  p.master.normalize = false
  p.master.limit = false
  split(p, c.id, tick(0.4), 90)
  const out = await renderTimeline(p, {}, () => {})
  const x = await loadTrack(out.master)
  assert.equal(x.channels.length, 2)
  assert.equal(x.channels[0].length, a.channels[0].length)
  const delta = x.channels[0].reduce((m, v, i) => Math.max(m, Math.abs(v - a.channels[0][i])), 0)
  assert(delta < 0.00012, String(delta))
  const bounce = {
    ...out,
    raw: [],
    cached: 0,
    seconds: 0,
    projectKey: revision(p),
    created: Date.now(),
  }
  const session = { project: p, bounce }
  await save(session, 'test')
  assert((await getSnapshots(p.id)).length > 0)
  assert.equal((await lastSession())?.project.id, p.id)
  const zip = await exportProject(session)
  const restored = await importProject(zip)
  assert.notEqual(restored.project.id, p.id)
  assert.equal(restored.bounce?.master.id, bounce.master.id)
  assert.equal(revision(restored.project), revision(p))
  const broken = new Uint8Array(await zip.arrayBuffer())
  broken[60] ^= 1
  await assert.rejects(importProject(new Blob([broken])), /CRC/)
  const stems = await stemPack(out.stems, out.master)
  const members = checkedZip(new Uint8Array(await stems.arrayBuffer()), {
    bytes: 10000000,
    files: 8,
    allow: () => 10000000,
  })
  assert.deepEqual(Object.keys(members), ['master.wav', 'tracks/001.wav', 'tracks.json'])
  assert.equal(await sha(members['master.wav'].buffer), out.master.id)
  assert.deepEqual((await loadTrack(s)).channels[0], a.channels[0])
})
test('32 + 48 kHz, pan, solo, mute, group send, mastering, FX bypass and WSOLA', async () => {
  const a = signal(32000, 1.2),
    b = signal(48000, 1.2, 330)
  const p = newProject('duet')
  addSource(p, await persistTrack(a, 'A'))
  addSource(p, await persistTrack(b, 'B'), 'harmony')
  p.tracks[0].pan = -1
  p.tracks[1].pan = 1
  const out = await renderTimeline(p, {}, () => {})
  assert.equal(out.master.rate, 48000)
  assert.equal(out.master.length, 57600)
  assert.equal(out.stems.length, 2)
  assert(out.meter.truePeak <= -1)
  assert.equal(out.meter.clips, 0)
  assert(Math.abs(out.meter.lufs + 16) < 0.03)
  p.tracks[0].solo = true
  const solo = await renderTimeline(p, {}, () => {})
  assert.equal(solo.master.rate, 32000)
  assert((await loadTrack(solo.master)).channels[1].every((x) => Math.abs(x) < 1e-10))
  p.tracks[0].send = 0.45
  p.master.fx.on = ['hp', 'eq', 'compress', 'deess', 'gate', 'reverb', 'delay', 'saturate']
  const fx = await renderTimeline(p, {}, () => {})
  assert.equal(fx.stems.length, 2)
  assert(fx.meter.truePeak <= -1 && Number.isFinite(fx.meter.lufs))
  p.master.fx.bypass = true
  const copy = a.channels[0].slice()
  effects([copy], a.rate, p.master.fx)
  assert.deepEqual(copy, a.channels[0])
  const altered = stretch(a, 1.2)
  assert.equal(altered.channels[0].length, 32000)
  const frequency = altered.channels[0].reduce(
    (n, v, i) => n + Number(i > 0 && v >= 0 && altered.channels[0][i - 1] < 0),
    0,
  )
  assert(Math.abs(frequency - 220) < 4)
  p.tracks[0].mute = true
  await assert.rejects(
    renderTimeline(p, {}, () => {}),
    /NO AUDIBLE/,
  )
})
test('cache isolation, PCM24 packing, deterministic TPDF, exact float roundtrip', async () => {
  const a = signal(),
    b = { ...a, rate: 48000 }
  assert.notEqual(await signalHash(a), await signalHash(b))
  assert.notEqual(await digest({ pitch: [0, 1] }), await digest({ pitch: [0, 2] }))
  assert.equal(await digest({ a: 1, b: 2 }), await digest({ b: 2, a: 1 }))
  await cachePut('test', a, 160000)
  assert.deepEqual(await cacheGet('test'), a)
  await clearFeatures()
  assert.equal(await cacheGet('test'), undefined)
  const bytes = await wav(a, 24).arrayBuffer(),
    v = new DataView(bytes)
  assert.equal(v.getUint16(20, true), 1)
  assert.equal(v.getUint16(34, true), 24)
  assert.equal(bytes.byteLength, 120044)
  assert.equal(await sha(bytes), await sha(await wav(a, 24).arrayBuffer()))
  assert.deepEqual(readNative(await wav(a).arrayBuffer()), a)
})

test('A fresh project backup restores a locally damaged asset with the same byte count', async () => {
  const { studioDB, verifiedBlob } = await import('../src/projects/store')
  const project = newProject()
  const s = await persistTrack(signal(48000, 1.1, 265), 'Archive integrity')
  addSource(project, s)
  const archive = await exportProject({ project })
  const before = new Uint8Array(await (await verifiedBlob(s.id)).arrayBuffer())
  before[before.length - 1] ^= 1
  await (await studioDB()).put('assets', new Blob([before]), s.id)
  await assert.rejects(verifiedBlob(s.id), /ASSET SHA-256/)
  const copy = await importProject(archive)
  assert.notEqual(copy.project.id, project.id)
  assert.equal(await sha(await (await verifiedBlob(s.id)).arrayBuffer()), s.id)
})
