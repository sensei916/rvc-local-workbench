// Run from a recovered Git workspace using node --import tsx tests/compare-dsp.mjs.
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const results = resolve(process.env.EVIDENCE || 'test-results')
mkdirSync(results, { recursive: true })
const tmp = mkdtempSync('tests/.compare-dsp-')
async function loadPrevious() {
  try {
    for (const name of ['dsp.ts', 'pitch.ts'])
      writeFileSync(join(tmp, name), execFileSync('git', ['show', 'vela-3-p3:src/engine/' + name]))
    return await Promise.all(
      ['dsp.ts', 'pitch.ts'].map((f) => import(pathToFileURL(resolve(tmp, f)).href)),
    )
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
const [ref, pitch] = await loadPrevious()
import * as next from '../src/engine/dsp.ts'
import * as retrieval from '../src/engine/pitch.ts'
import assert from 'node:assert/strict'
import { cpus } from 'node:os'
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
const hash = (b) => createHash('sha256').update(b).digest('hex')
const fixture = (n, g = 0.85, phase = 0) =>
  Float32Array.from(
    { length: n },
    (_, i) =>
      g *
      (Math.sin(i * 0.014 + phase) +
        0.07 * Math.sin(i * 0.65 + phase) +
        0.08 * Math.cos(i * 3.08 + phase)),
  )
const a = fixture(480057, 0.9),
  b = fixture(480057, 0.71, 2),
  c = fixture(480057, 1.8),
  ch = [a, b]
const metrics = []
function speed(tag, n, task) {
  const values = [[], []],
    ops = [() => task(ref, pitch), () => task(next, retrieval)]
  const baseline = ops[0](),
    test = ops[1]()
  assert.deepEqual(test, baseline, tag)
  const sha256 = hash(test)
  for (let i = 0; i < n; i++)
    for (const j of i % 2 ? [1, 0] : [0, 1]) {
      const t0 = performance.now(),
        out = ops[j]()
      values[j].push(+(performance.now() - t0).toFixed(2))
      assert.equal(hash(out), sha256, tag)
    }
  const [before, after] = values.map((list) => [...list].sort((a, b) => a - b)[Math.floor(n / 2)])
  const row = {
    tag,
    before,
    after,
    ms: values,
    reductionPct: +(100 * (1 - after / before)).toFixed(2),
    sha256,
  }
  metrics.push(row)
  console.log(tag, before, '→', after, 'ms', row.reductionPct, '%')
}
for (const n of [
  1, 2, 3, 7, 8, 13, 14, 15, 16, 17, 31, 32, 33, 1023, 65534, 65535, 65536, 65537, 131073,
]) {
  const inputs = [a.slice(0, n), b.slice(0, n)]
  for (const key of ['peaks', 'limit', 'master'])
    assert.deepEqual(next[key](inputs, 40000), ref[key](inputs, 40000), key + ' ' + n)
  for (const rates of [
    [40000, 48000],
    [40000, 44100],
    [96000, 16000],
  ]) {
    if (Math.round((n * rates[1]) / rates[0]) === 0) {
      for (const lib of [ref, next]) assert.throws(() => lib.resample(inputs[0], ...rates), /PCM/)
    } else assert.deepEqual(next.resample(inputs[0], ...rates), ref.resample(inputs[0], ...rates))
  }
}
for (const d of [256, 768]) {
  for (const n of [1, 3, 8, 9, 10, 32, 1024]) {
    const centers = fixture(n * d, 0.1),
      book = { n, d, centers }
    for (const query of [centers.slice(0, d), fixture(d), fixture(d, 0.14, 4)]) {
      for (const task of ['neighbors', 'safeNeighbor'])
        assert.deepEqual(retrieval[task](query, book), pitch[task](query, book))
    }
  }
}
speed('check stereo 12s', 7, (x) => {
  x.check(a)
  return x.check(b)
})
speed('4x true peak stereo 12s', 7, (x) => x.peaks(ch))
speed('resample 40k to 44.1k 12s', 7, (x) => x.resample(a, 40000, 44100))
speed('match 40k mono + ceiling 12s', 5, (x) => x.master([c], 40000, [b])[0])
speed('finish 40k mono 12s', 5, (x) => x.finish(a, b, 40000, 0.8))
const book = { n: 128, d: 768, centers: fixture(128 * 768, 0.5) }
speed('PPRI 128x768, 96 queries', 7, (_, p) => {
  const t = new Float32Array(96 * 768)
  for (let i = 0; i < 96; i++)
    t.set(p.safeNeighbor(a.subarray(i * 1024, i * 1024 + 768), book), 768 * i)
  return t
})
writeFileSync(
  join(results, 'dsp-micro.json'),
  JSON.stringify(
    {
      cpu: cpus()[0].model,
      node: process.version,
      compare:
        'vela-3-p3 vs Aurora optimized. Node local repeated DSP only. Exact samples and 1–131073 edge tests. Not browser inference.',
      metrics,
    },
    null,
    2,
  ) + '\n',
)
