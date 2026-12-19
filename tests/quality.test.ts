import { join } from '../src/engine/windows'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  check,
  gate,
  limit,
  lufs,
  master,
  amp,
  peak,
  harsh,
  repair,
  resample,
  finish,
  cosine,
} from '../src/engine/dsp'
import {
  adapt,
  codebook,
  defaults,
  neighbors,
  octaves,
  suggest,
  mel,
  decodePitch,
} from '../src/engine/pitch'
import { wav, mp3 } from '../src/engine/audio'
import { separate } from '../src/engine/mdx'
const tone = (r: number, f: number, s = 1) =>
  Float32Array.from({ length: r * s }, (_, i) =>
    Math.sin((i * 2 * Math.PI * f) / r),
  )
for (const r of [32000, 40000, 48000]) {
  test('BS.1770 + true peak + time alignment ' + r, () => {
    const x = tone(r, 1000),
      y = x.map((v) => v * 0.1)
    const c = master([x.map((v) => v * 0.05)], r, [y])
    const error = Math.abs(lufs(c, r) - lufs([y], r))
    assert.ok(error < 0.002)
    assert.ok(Math.abs(lufs([x], r) + 3) < 0.06)
    const impulse = new Float32Array(r)
    impulse[889] = 1.7
    const out = limit([impulse, x.map((v) => v * 1.24)], r)
    const db = 20 * Math.log10(peak(out))
    console.log({
      r,
      lu: error,
      dBTP: db,
      offset: out[0].indexOf(Math.max(...out[0])) - 889,
    })
    assert.ok(db <= -1)
    assert.equal(out[0].length, r)
    assert.equal(out[0].indexOf(Math.max(...out[0])), 889)
    assert.ok(
      out.every((x) => x.every((v) => Number.isFinite(v) && Math.abs(v) < 1)),
    )
  })
  test('HARSH relative HF, clean input unity ' + r, () => {
    const body = tone(r, 1000),
      hf = tone(r, 6400)
    const ref = body.map((v, i) => 0.2 * v + 0.02 * hf[i]),
      hot = body.map((v, i) => 0.2 * v + 0.044 * hf[i])
    const processed = harsh(ref, hot, r)
    function delta(x: Float32Array) {
      const dot = (a: Float32Array) =>
        a
          .subarray(r / 4, (3 * r) / 4)
          .reduce((s, v, j) => s + x[j + r / 4] * v, 0)
      return 20 * Math.log10(dot(processed) / dot(hot))
    }
    console.log({ r, hf: delta(hf), mid: delta(body) })
    assert.ok(delta(hf) < -2.3 && delta(hf) > -3.4)
    assert.ok(Math.abs(delta(body)) < 0.01)
    assert.deepEqual(harsh(ref, ref, r), ref)
  })
}
test('silence at edges, weak voice, consonant, internal margin', () => {
  const r = 40000,
    x = new Float32Array(3 * r),
    y = x.map(() => 0.02)
  x.fill(2e-6, r / 2, r)
  x.fill(0.01, 2 * r, 2.4 * r)
  const z = gate(x, y, r)
  for (const t of [0, 0.15, 1.5, 2.9, 2.999]) assert.equal(z[t * r], 0)
  for (const t of [0.6, 1.17, 1.83, 2.2]) assert.equal(z[t * r], y[t * r])
  assert.deepEqual(
    gate(new Float32Array(r), y.slice(0, r), r),
    new Float32Array(r),
  )
})
test('reject malformed and nonfinite PCM, repair isolated defects', () => {
  for (const bad of [NaN, Infinity, -Infinity])
    assert.throws(() => limit([Float32Array.of(bad)], 48000))
  assert.throws(() => gate(tone(8, 1), tone(9, 1), 48000))
  const x = new Float32Array(80)
  x[50] = 0.9
  x.fill(1, 5, 10)
  assert.deepEqual(repair(x), new Float32Array(80))
})
test('OCTAVE_FIX confidence, pitch contour, register bounds', () => {
  let x = new Float32Array(120).fill(225)
  x.fill(450, 20, 30)
  x.fill(112.5, 50, 55)
  x.fill(450, 81)
  const c = x.map(() => 0.9)
  assert.deepEqual(octaves(x, c), x)
  assert.deepEqual(octaves(x), x)
  const y = octaves(x, c.fill(0.3, 20, 30).fill(0.4, 50, 55))
  assert.ok(y.slice(0, 81).every((f) => f === 225))
  assert.equal(y[100], 450)
  const a = adapt(y, { ...defaults, registerAdaptation: 1, registerPitch: 1 })
  assert.ok(a.index[119] < defaults.indexRate)
  assert.ok(a.f0[119] >= Math.fround(450 * 2 ** (-2 / 12)))
  assert.equal(suggest(y, 450, 0.35, false).controls.pitch, 12)
})
test('PPRI exact hit and invalid dimension', () => {
  let a = new ArrayBuffer(16 + 2 * 256 * 4)
  new Uint32Array(a, 0, 4).set([0x49525050, 1, 2, 256])
  new Float32Array(a, 16).fill(0.3, 256)
  const b = codebook(a),
    x = new Float32Array(256).fill(0.3)
  assert.deepEqual(neighbors(x, b), x)
  assert.throws(() => neighbors(x.slice(1), b))
})
test('mel front end, RMVPE salience and aligned resampling', () => {
  assert.equal(check(mel(tone(16000, 440))).length, 128 * 160)
  const raw = new Float32Array(360)
  raw[165] = 0.95
  assert.ok(decodePitch(raw, [1, 1, 360], 1).f0[0] > 200)
  const x = new Float32Array(48000)
  x[24000] = 1
  const y = resample(x, 48000, 40000)
  assert.equal(y.indexOf(Math.max(...y)), 20000)
})
test('4 s Hann overlap against full simulated identity, fixed master', () => {
  const r = 40000,
    x = tone(r, 440, 5).map((v) => v * 0.2),
    y = new Float32Array(x.length)
  for (let pos = 0; pos < x.length; pos += 3.6 * r) {
    const slice = x.slice(pos, pos + 4 * r)
    join(y, slice, pos, 0.4 * r)
  }
  const run = (a: Float32Array) => master([finish(x, a, r, 1)], r, [x])[0]
  assert.deepEqual(run(x), run(y))
})
test('MDX identity graph, compensation and stereo sum', async () => {
  const x = tone(44100, 440, 0.3),
    y = tone(44100, 660, 0.3)
  const z = await separate(
    [x, y],
    async (a) => a,
    () => {},
  )
  assert.ok(Math.abs(z.voices[0][3100] - 1.009 * x[3100]) < 1e-4)
  assert.ok(
    z.voices[1].every((v, i) => Math.abs(v + z.back[1][i] - y[i]) < 1e-6),
  )
})
test('WAV Float32, MP3 from 40k source', async () => {
  const t = { channels: [tone(40000, 440)], rate: 40000 },
    data = new DataView(await wav(t).arrayBuffer())
  assert.equal(data.getUint16(20, true), 3)
  assert.equal(data.byteLength, 44 + 160000)
  assert.ok((await mp3(t)).size > 38000)
})
