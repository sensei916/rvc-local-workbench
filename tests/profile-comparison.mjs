// Legacy 2.0 comparisons. The current A11 runner is pairs-v3.mjs.
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { measure, evidence, pins } from './probe-core.mjs'
const env = process.env
const engineOnly = env.ENGINE_ONLY === '1'
const current = resolve(env.CURRENT_DIST || 'dist')
const before = await measure('P1', resolve(env.BASELINE_DIST), 4791)
const after = await measure('current', current, 4792)
assert.deepEqual(before.input, after.input)
assert.equal(before.browser, after.browser)
assert.equal(new Set([...before.runs, ...after.runs].map((x) => x.hash)).size, 1)
const ratio = (a, b) => Math.round((10000 * (a - b)) / a) / 100
const rss = (x) =>
  x.runs.every((r) => r.rss) ? Math.max(...x.runs.map((r) => r.rss.peak.bytes)) : null
const report = {
  conditions: {
    surface: engineOnly
      ? 'Engine API only, no application UI, GPU disabled in both browsers'
      : 'Classic page plus engine API',
    backend:
      'Chromium / WASM SIMD f32 × 1, 1440x900, localhost, no SW, initial model files already imported; fresh browser per build. One pair, no thermal control.',
    signal:
      '220 Hz sine, 40 kHz mono, 12 s + 57 samples, 15 ms ramps. Not a trained voice or a listening test.',
    rss: 'Peak of sampled sum of resident pages for this launched browser and descendants; includes shared pages more than once. No GPU accounting. No extrapolation to physical phones.',
    pins,
  },
  before,
  after,
  percentReduction: {
    coldMs: ratio(before.runs[0].ms, after.runs[0].ms),
    repeatMs: ratio(before.runs[1].ms, after.runs[1].ms),
    rss: rss(before) && rss(after) ? ratio(rss(before), rss(after)) : null,
  },
}
writeFileSync(join(evidence, 'comparison.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
if (env.CROSS_WINDOW === '1') {
  const longer = await measure('45s', current, 4793, true)
  writeFileSync(join(evidence, 'cross-window.json'), JSON.stringify(longer, null, 2) + '\n')
}
