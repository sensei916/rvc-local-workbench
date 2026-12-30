import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cpus, totalmem, freemem, arch, release } from 'node:os'
import assert from 'node:assert/strict'
import { measure, pins, evidence } from './probe-core.mjs'
const env = process.env
const baseline = resolve(env.BASELINE_DIST)
const current = resolve(env.CURRENT_DIST || 'dist')
const getRelease = (root) => JSON.parse(readFileSync(join(root, 'offline-assets.json'))).release
const ids = [getRelease(baseline), getRelease(current)]
const file = join(evidence, 'paired-probes.json')
const machine = {
  os: process.platform,
  arch: arch(),
  kernel: release(),
  cpu: cpus()[0].model,
  logical: cpus().length,
  totalmem: totalmem(),
}
const record = {
  machine,
  ids,
  pins,
  settings: {
    signal: '220 Hz diagnostic sine with 15 ms ramps, 40 kHz mono, 480057 samples.',
    model: 'Self-generated interface fixture, no trained RVC voice or listening claim.',
    engine:
      'Engine API from release static files, no UI or Service Worker. Same CSS viewport, single-threaded WASM SIMD, float32. Import excluded from conversion. Fresh Chromium process per build per pair.',
    sampling:
      'Linux /proc subtree RSS, shared pages counted per process. 80 ms target interval. Includes workers. GPU disabled. No thermal controls.',
    pairOrder: 'AB / BA / AB. cold then repeat in same browser per build.',
  },
  pairs: [],
  errors: [],
}
if (env.RESUME === '1') {
  const prev = JSON.parse(readFileSync(file))
  assert.deepEqual(prev.ids, ids)
  assert.deepEqual(prev.machine, machine)
  assert.deepEqual(prev.pins, pins)
  record.pairs = prev.pairs
  record.errors = prev.errors
}
const save = () => writeFileSync(file, JSON.stringify(record, null, 2) + '\n')
const count = Number(env.ROUNDS || 3)
assert.ok(Number.isInteger(count) && count >= 1 && count <= 9)
const median = (values) => {
  const a = values.slice().sort((x, y) => x - y)
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2
}
const ratio = (a, b) => Math.round((1e4 * (a - b)) / a) / 100
for (let i = record.pairs.length; i < count; i++) {
  const p = { round: i + 1, order: i % 2 === 0 ? ['v2', 'v3'] : ['v3', 'v2'] }
  for (const key of p.order) {
    const v = key === 'v3'
    try {
      const free = freemem()
      p[key] = await measure(
        key,
        v ? current : baseline,
        v ? 4842 : 4841,
        false,
        v ? '/studio-3/' : '/studio-next/',
        true,
      )
      p[key].freeMemoryAtLaunch = free
      p[key].runs.forEach((x) => assert(x.rss && x.rss.samples > 0))
    } catch (e) {
      record.errors.push({ round: p.round, key, error: String(e).slice(0, 500) })
      save()
      throw e
    }
  }
  assert.equal(p.v2.browser, p.v3.browser)
  assert.deepEqual(p.v2.input, p.v3.input)
  p.equalPCM = new Set([...p.v2.runs, ...p.v3.runs].map((r) => r.hash)).size === 1
  for (const k of ['v2', 'v3']) {
    const a = p[k].runs[0]
    assert(a.backend.some((x) => x.includes('WASM')))
    assert(!a.backend.some((x) => x.includes('WebGPU')))
  }
  record.pairs.push(p)
  save()
  assert.ok(p.equalPCM, 'PCM drift')
}
record.summary = ['cold', 'repeat'].map((pass, i) => {
  const metrics = {}
  for (const [name, get] of Object.entries({
    milliseconds: (r) => r.ms,
    rtf: (r) => r.rtf,
    firstProgressMs: (r) => r.firstProgressMs,
    peakRSS: (r) => r.rss.peak.bytes,
    mainThreadMaxTimerDelayMs: (r) => r.mainThreadMaxTimerDelayMs,
    mainJsHeapMaxBytes: (r) => r.mainJsHeapMaxBytes,
  })) {
    const one = (key) => median(record.pairs.map((pair) => get(pair[key].runs[i])))
    const v2 = one('v2'),
      v3 = one('v3')
    metrics[name] = { v2, v3, reductionPct: v2 ? ratio(v2, v3) : null }
  }
  return { pass, metrics }
})
record.equalPCM =
  new Set(record.pairs.flatMap((p) => [...p.v2.runs, ...p.v3.runs].map((r) => r.hash))).size === 1
record.passed = record.equalPCM && record.pairs.length >= 3 && record.errors.length === 0
save()
console.log(JSON.stringify({ passed: record.passed, summary: record.summary }))
