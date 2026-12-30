import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import 'fake-indexeddb/auto'
import {
  readNetwork,
  trial,
  testVoice,
  convertPalette,
  SpectralMapper,
} from '../src/engine/palette/spectral'
import { definition, installPalette, profileIds } from '../src/engine/palette/registry'
import { sha } from '../src/engine/assets/download'
import { contour } from '../src/engine/analysis/contour'
import { loadTrack, persistTrack } from '../src/projects/store'
const m = JSON.parse(readFileSync('public/palettes/models/manifest.json', 'utf8'))
const hashes = new Set<string>()
for (const [i, id] of profileIds.entries())
  test(id + ' validates all components and runs the trained transfer locally', async () => {
    const spec = definition(id)
    const meta = m[spec.key]
    const chunks = meta.chunks.map((k: string) => readFileSync('public/palettes/' + k))
    for (const [j, b] of chunks.entries())
      assert.equal(await sha(Uint8Array.from(b).buffer), meta.chunkSha256[j])
    const bytes = Uint8Array.from(Buffer.concat(chunks)).buffer
    assert.equal(bytes.byteLength, spec.bytes)
    assert.equal(await sha(bytes), spec.hash)
    assert.throws(() => readNetwork(bytes, i ^ 1), /SHAPE/)
    const bad = bytes.slice(0)
    new DataView(bad).setFloat32(76, NaN, true)
    assert.throws(() => readNetwork(bad, i), /COEFFICIENT/)
    const net = readNetwork(bytes, i),
      result = trial(net, () => {})
    assert.equal(result.frames, 38400)
    assert(result.delta > 0.01)
    const t = testVoice()
    const profile = convertPalette(
      t,
      net,
      { pitch: 0, protect: 0.12, strength: 1, rms: 1 },
      () => {},
    )
    const hash = await sha(profile.vocal.slice().buffer)
    assert(!hashes.has(hash))
    hashes.add(hash)
    assert(
      Math.abs(contour(t).median - contour({ rate: 48000, channels: [profile.vocal] }).median) <= 1,
    )
    const { hz, hop, voiced } = contour({ rate: 48000, channels: [profile.vocal] })
    assert(voiced > 0.9)
    // AU-11. Analytic calibration sweep, 167 Hz + 22 Hz/s, 32.5 ms window.
    hz.forEach((f, k) => {
      if (f) assert(Math.abs(f - 167 - 22 * (k * hop + 0.01625)) < 2, 'octave at ' + k)
    })
    const s = await persistTrack({ rate: 48000, channels: [profile.vocal] }, 'palette', 'vocal')
    assert.deepEqual((await loadTrack(s)).channels[0], profile.vocal)
    console.log(id, result, 'render', hash)
  })
test('no model permission means zero requests for any asset', async () => {
  const original = globalThis.fetch
  let count = 0
  try {
    globalThis.fetch = async () => {
      count++
      throw Error('denied')
    }
    await assert.rejects(installPalette('aurora-lumen', []), /NOT APPROVED/)
    assert.equal(count, 0)
  } finally {
    globalThis.fetch = original
  }
})
test('pitch shift tracks a stable test tone across block edges without changing duration', () => {
  const x = Float32Array.from(
    { length: 192010 },
    (_, i) => Math.sin((2 * Math.PI * 220 * i) / 48000) * 0.3,
  )
  for (const pitch of [-5, 0, 7]) {
    const opts = { pitch, strength: 1, protect: 0.15, rms: 0.9 }
    const full = new SpectralMapper(48000, opts).process(x)
    const live = new SpectralMapper(48000, opts),
      out = new Float32Array(x.length)
    for (let i = 0; i < x.length; i += 65536)
      out.set(live.process(x.subarray(i, i + 65536 + 2048), Math.min(65536, x.length - i)), i)
    const diff = out.reduce((m, v, i) => Math.max(m, Math.abs(v - full[i])), 0)
    assert(diff < 1e-5, 'continuity ' + diff)
    const f = contour({ rate: 48000, channels: [out] }).median
    assert(Math.abs(f - 220 * 2 ** (pitch / 12)) < 2, 'observed ' + f)
    if (!pitch) assert(out.every((s, i) => Math.abs(s - x[i]) < 1e-5))
  }
})
