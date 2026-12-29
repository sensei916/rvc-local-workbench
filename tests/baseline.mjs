import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
const base = '/studio-next/'
const web = await preview({ base, preview: { host: '127.0.0.1', port: 4762, strictPort: true } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage'],
})
const url = 'http://127.0.0.1:4762' + base
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
  const leaks = [],
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const req = route.request()
    if ((req.url().startsWith(url) || /^(blob|data):/.test(req.url())) && req.method() === 'GET')
      return route.continue()
    leaks.push(req.method() + ' ' + req.url())
    return route.abort()
  })
  await page.goto(url + '?rvc')
  await page.waitForSelector('button', { timeout: 30000 })
  const fixtures = process.env.PROBES
    ? ['rmvpe.onnx', 'hubert.onnx', 'probe.onnx', 'retrieval.bin'].map((k) => [
        k,
        [...readFileSync(join(process.env.PROBES, k))],
      ])
    : []
  const result = await page.evaluate(async (fixtures) => {
    const { createLocalRvcEngine } = await import('./engine.js')
    const api = createLocalRvcEngine({ mirrors: [], gpu: false, history: false })
    const voices = await api.listVoices()
    const rate = 40000,
      source = new AudioBuffer({ numberOfChannels: 1, sampleRate: rate, length: rate * 12 + 57 })
    const x = source.getChannelData(0)
    for (let i = 0; i < x.length; i++)
      x[i] =
        Math.sin((2 * Math.PI * 220 * i) / rate) * 0.15 * Math.min(1, i / 600, (x.length - i) / 600)
    const sha = async (a) =>
      [...new Uint8Array(await crypto.subtle.digest('SHA-256', a))]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
    const out = {
      rows: voices.length,
      input: await sha(x.buffer),
      samples: source.length,
      rate,
      runs: [],
      browser: navigator.userAgent,
    }
    for (let run = 0; run < 2; run++) {
      let t = performance.now()
      const health = await api.inspectInput(source)
      const inspectMs = performance.now() - t
      t = performance.now()
      const wav = await api.exportAudio(source, 'wav')
      const wavMs = performance.now() - t
      out.runs.push({
        inspectMs,
        wavMs,
        health,
        wavSize: wav.size,
        wavHash: await sha(await wav.arrayBuffer()),
      })
    }
    if (fixtures.length) {
      try {
        const files = fixtures.map(([k, a]) => new File([Uint8Array.from(a)], k))
        await api.importModels(files.slice(0, 2), { rightsConfirmed: true })
        const v = await api.importModels(files.slice(2), {
          rightsConfirmed: true,
          rate: 40000,
          encoder: 'hubert.onnx',
        })
        const timing = []
        for (let i = 0; i < 2; i++) {
          const t = performance.now()
          const r = await api.convert({ input: source, modelId: v.id, mode: 'voice' })
          timing.push({
            ms: performance.now() - t,
            hash: await sha(r.audio.getChannelData(0).buffer),
            samples: r.audio.length,
            rate: r.audio.sampleRate,
          })
        }
        out.syntheticOnnx = timing
      } catch (e) {
        out.syntheticOnnx = String(e)
      }
    }
    return out
  }, fixtures)
  assert.equal(result.rows, 61)
  assert.equal(result.runs[0].wavHash, result.runs[1].wavHash)
  assert.equal(result.runs[0].wavSize, 44 + result.samples * 4)
  assert.deepEqual(leaks, [])
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ ...result, leaks, errors }, null, 2))
} finally {
  await browser.close()
  await web.close()
}
