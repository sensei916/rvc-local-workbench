import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { amp, lufs, peak, resample } from '../src/engine/dsp'
import { stretch } from '../src/engine/mix/effects'
import { stretchInput } from '../src/engine/mix/stretch-stream'
import { stitch } from '../src/engine/mix/stitch'
import { renderTimeline, monitorSource } from '../src/engine/mix/render'
import { flac } from '../src/engine/mix/flac'
import { mp3 } from '../src/engine/audio'
import { streamEncoded, StreamingDelivery } from '../src/engine/mix/encode-stream'
import { ChunkedPCMStore } from '../src/projects/pcm'
import { shaBlob } from '../src/projects/files'
import { loadTrack, persistTrack } from '../src/projects/store'
import { tick, addSource, newProject, change, allClips } from '../src/timeline/model'
import { analyze, contour } from '../src/engine/analysis/contour'
const wave = (rate = 40000, hz = 270, n = rate * 4 + 1) => ({
  rate,
  channels: [
    Float32Array.from(
      { length: n },
      (_, i) =>
        0.12 * Math.sin((2 * Math.PI * i * hz) / rate) +
        0.1 * Math.sin((2 * Math.PI * i * 5 * hz) / rate),
    ),
  ],
})
const nop = () => {}
test('24-bit packet encoding, resampling and MP3 frame boundaries match single-buffer output', async () => {
  const t = wave(),
    s = await persistTrack(t, 'original')
  const r = new StreamingDelivery(await ChunkedPCMStore.open(s), 48000)
  const expected = resample(t.channels[0], t.rate, 48000)
  for (let a = 0; a < r.frames; a += 39473) {
    const end = Math.min(a + 39473, r.frames)
    assert.deepEqual((await r.read(a, end)).channels[0], expected.slice(a, end))
  }
  assert.equal(await shaBlob(await streamEncoded(s, 'flac', nop)), await shaBlob(flac(t, nop)))
  assert.equal(await shaBlob(await streamEncoded(s, 'mp3', nop)), await shaBlob(await mp3(t)))
})
test('chunked WSOLA shares correlation offsets across channels, including fractional final packet', async () => {
  const t = wave(32000, 211)
  t.channels.push(t.channels[0].map((x) => -x))
  const s = await persistTrack(t, 'field'),
    r = await ChunkedPCMStore.open(s)
  for (const speed of [0.72, 1.23]) {
    const dst = await stretchInput({ ...s, read: (a, b) => r.read(a, b) }, speed, 't')
    const result = await loadTrack(dst),
      expected = stretch(t, speed)
    const err = result.channels[0].reduce(
      (m, x, i) => Math.max(m, Math.abs(x - expected.channels[0][i])),
      0,
    )
    assert(err < 1e-6, 'delta ' + err)
    assert(result.channels[1].every((x, i) => Math.abs(x + result.channels[0][i]) < 1e-6))
  }
})
test('editing one lane reuses the other two, master-only edit reuses premaster and returns', async () => {
  const p = newProject()
  for (const r of [32000, 40000, 48000])
    addSource(p, await persistTrack(wave(r, r / 125, r * 3), 'Track ' + r))
  p.tracks[0].send = 0.3
  p.tracks[1].automation = {
    gain: [
      { at: 0, value: -6 },
      { at: tick(3), value: 0 },
    ],
    pan: [
      { at: 0, value: -1 },
      { at: tick(3), value: 1 },
    ],
  }
  const out = await renderTimeline(p, {}, nop)
  assert.equal(out.master.rate, 48000)
  assert.equal(out.stems.length, 4)
  const q = change(p, (p) => {
    p.tracks[2].fx.on = ['eq']
    p.tracks[2].fx.eqDb = -13
  })
  const b = await renderTimeline(q, {}, nop)
  assert.deepEqual(
    b.graph.filter((h) => h.stage === 'bus').map((h) => h.hit),
    [true, true, false],
  )
  const j = change(q, (p) => {
    p.master.target = -20
    p.master.ceiling = -3
  })
  const c = await renderTimeline(j, {}, nop)
  assert(c.graph.filter((h) => ['premaster', 'bus', 'send'].includes(h.stage)).every((h) => h.hit))
  assert.notEqual(c.master.id, b.master.id)
  assert.equal((await monitorSource(j, nop)).id, c.master.id)
  const x = await loadTrack(c.master)
  assert(Math.abs(c.meter.lufs - lufs(x.channels, x.rate)) < 1e-5)
  assert(peak(x.channels) <= amp(-3) + 1e-6)
  const k = change(j, (d) => {
    d.tracks.reverse()
    d.tracks[0].solo = true
  })
  assert.equal((await renderTimeline(k, {}, nop)).stems.length, 1)
  const lock = change(k, (d) => {
    allClips(d)[0].locked = true
  })
  assert.throws(
    () =>
      change(lock, (d) => {
        allClips(d)[0].gain++
      }),
    /LOCKED/,
  )
})
test('true peak at a page splice meets custom ceiling with no non-finite samples', async () => {
  const t = wave(48000, 1220)
  t.channels[0][65535] = 1.6
  t.channels[0][65536] = -1.7
  const p = newProject()
  addSource(p, await persistTrack(t, 'attack'))
  p.master.ceiling = -3.2
  const out = await renderTimeline(p, {}, nop),
    r = await loadTrack(out.master)
  assert(peak(r.channels) <= amp(-3.2) + 1e-6)
  assert.equal(out.meter.clips, 0)
  assert(Math.abs(20 * Math.log10(peak(r.channels)) - out.meter.truePeak) < 0.0002)
})
test('native stitch preserves overlapping samples at exact clock and detects gaps', async () => {
  const t = wave(40000, 263, 150001)
  const left = await persistTrack(
    { rate: t.rate, channels: [t.channels[0].slice(0, 80000)] },
    'part1',
  )
  const right = await persistTrack(
    { rate: t.rate, channels: [t.channels[0].slice(76000)] },
    'part2',
  )
  const out = await stitch(
    [
      { at: 0, vocal: left },
      { at: 76000, vocal: right },
    ],
    150001,
    'target',
    nop,
  )
  assert.deepEqual(await loadTrack(out.vocal), t)
  await assert.rejects(
    stitch(
      [
        { at: 0, vocal: left },
        { at: 82000, vocal: right },
      ],
      150001,
      'gap',
      nop,
    ),
    /GAP/,
  )
})
test('11-second contour and multilevel peaks preserve exact global positions across pages', async () => {
  const t = wave(48000, 240, 48000 * 11 + 9),
    s = await persistTrack(t, 'speaker')
  const result = await analyze(s)
  assert(result.levels.length)
  assert.deepEqual(result.pitch, contour(t))
  assert.equal(result.peaks.min.length, Math.ceil(s.length / 256))
  assert(Math.abs(result.report.lufs - lufs(t.channels, t.rate)) < 1e-5)
})
