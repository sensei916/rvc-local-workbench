// Exercise automatic model resolution against an isolated static test mirror.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
  rmSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const root = mkdtempSync(join(tmpdir(), 'vela-test-'))
const probes = process.env.PROBES
if (!probes) throw Error('PROBES required')
const source = join(root, 'input'),
  dest = join(root, 'mirror')
mkdirSync(join(source, 'previews'), { recursive: true })
for (const name of ['rmvpe.onnx', 'hubert.onnx'])
  copyFileSync(join(probes, name), join(source, name))
const { wav } = await import('../src/engine/audio.ts')
const sample = wav(
  {
    rate: 40000,
    channels: [
      Float32Array.from(
        { length: 120000 },
        (_, i) => 0.08 * Math.sin(i * 0.06),
      ),
    ],
  },
  16,
)
writeFileSync(
  join(source, 'previews/arona.wav'),
  new Uint8Array(await sample.arrayBuffer()),
)
execFileSync(process.execPath, ['scripts/mirror.mjs', source, dest])
const web = await preview({
  preview: { host: '127.0.0.1', port: 4399, strictPort: true },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
})
try {
  const url = 'http://127.0.0.1:4399/'
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  const seen = [],
    blocked = []
  await ctx.route('**/*', (route) => {
    const request = route.request(),
      u = request.url()
    if (!u.startsWith(url) || request.method() !== 'GET') {
      blocked.push(u)
      return route.abort()
    }
    if (u.startsWith(url + 'mirror/')) {
      const file = u.slice(url.length)
      if (
        !/^mirror\/models\/(?:manifest\.json|previews\/arona\.wav|[0-9a-f]{64}\.bin)$/.test(
          file,
        )
      ) {
        blocked.push(file)
        return route.abort()
      }
      seen.push(file)
      return route.fulfill({ path: join(root, file) })
    }
    return route.continue()
  })
  await page.goto(url)
  const fixtures = ['probe.onnx', 'retrieval.bin'].map((k) => [
    k,
    Array.from(readFileSync(join(probes, k))),
  ])
  const result = await page.evaluate(async (fixtures) => {
    const { createLocalRvcEngine } = await import('./engine.js')
    const e = createLocalRvcEngine({
      gpu: false,
      mirrors: ['./mirror/'],
      history: false,
    })
    const blob = await e.getPreviewAudio('arona')
    const cached = await e.getPreviewAudio('arona')
    if (cached.size !== blob.size || (await e.getCacheStatus()).bytes)
      throw Error('PREVIEW')
    const input = await e.decodeAudio(blob)
    const voice = await e.importModels(
      fixtures.map(([k, data]) => new File([Uint8Array.from(data)], k)),
    )
    let bytes = 0
    const out = await e.convert({
      input,
      mode: 'voice',
      modelId: voice.id,
      onProgress: (e) => {
        bytes = Math.max(bytes, e.bytesLoaded)
      },
    })
    const local = createLocalRvcEngine({ mirrors: [], gpu: false })
    const health = await local.analyzeInputAudio(input, { modelId: voice.id })
    return {
      rate: out.audio.sampleRate,
      length: out.audio.length,
      bytes,
      hz: health.medianF0Hz,
      count: (await e.getCacheStatus()).items.length,
    }
  }, fixtures)
  assert.equal(result.rate, 40000)
  assert.equal(result.length, 120000)
  assert.equal(result.hz, 220)
  assert.equal(result.count, 4)
  assert.ok(result.bytes > 0)
  assert.equal(seen.filter((x) => x.endsWith('.bin')).length, 2)
  assert.equal(seen.filter((x) => x.endsWith('.wav')).length, 1)
  assert.deepEqual(blocked, [])
  console.log(
    'PASS static mirror, preview, on-demand download and cache-only analysis',
    result,
  )
} finally {
  await browser.close()
  web.httpServer.close()
  rmSync(root, { recursive: true, force: true })
}
