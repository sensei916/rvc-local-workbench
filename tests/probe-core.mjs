// Same browser, viewport, private test profile, signal, API and backend on both builds.
// Optional Linux-only RSS sampling is limited to this Playwright browser and its children.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readBytes } from './rss.mjs'
const env = process.env
const probes = env.PROBES,
  evidence = resolve(env.EVIDENCE || 'test-results')
if (!env.BASELINE_DIST || !probes)
  throw Error(
    'Set BASELINE_DIST to the baseline release dist and PROBES to tests/fixtures.py output.',
  )
mkdirSync(evidence, { recursive: true })
const fixtures = ['rmvpe.onnx', 'hubert.onnx', 'probe.onnx', 'retrieval.bin'].map((k) => [
  k,
  [...readFileSync(join(probes, k))],
])
export { evidence }
export const pins = Object.fromEntries(
  fixtures.map(([k, a]) => [k, createHash('sha256').update(Buffer.from(a)).digest('hex')]),
)
export async function measure(
  label,
  dir,
  port,
  long = false,
  base = '/studio-next/',
  engineOnly = env.ENGINE_ONLY === '1',
) {
  const server = await preview({
    configFile: false,
    root: resolve(dir, '..'),
    base,
    build: { outDir: resolve(dir) },
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
  const origin = 'http://127.0.0.1:' + port + base
  const host = await chromium.launchServer({
    executablePath: env.CHROME_PATH || undefined,
    args: [
      ...(engineOnly ? ['--disable-gpu'] : []),
      '--disable-dev-shm-usage',
      '--enable-precise-memory-info',
      '--autoplay-policy=no-user-gesture-required',
    ],
  })
  const browser = await chromium.connect(host.wsEndpoint())
  const outbound = [],
    errors = []
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
      locale: 'zh-CN',
      serviceWorkers: 'block',
    })
    const page = await context.newPage()
    page.on('pageerror', (e) => errors.push(String(e)))
    await context.route('**/*', (route) => {
      const r = route.request()
      if (engineOnly && r.url() === origin + 'engine-bench.html' && r.method() === 'GET')
        return route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><meta charset="utf-8"><title>Engine API benchmark</title>',
        })
      if ((r.url().startsWith(origin) || /^(blob|data):/.test(r.url())) && r.method() === 'GET')
        return route.continue()
      outbound.push(r.method() + ' ' + r.url())
      return route.abort()
    })
    const start = Date.now()
    await page.goto(origin + (engineOnly ? 'engine-bench.html' : '?classic&rvc'))
    if (!engineOnly) await page.locator('button').first().waitFor({ timeout: 50000 })
    const firstControlMs = engineOnly ? null : Date.now() - start
    const input = await page.evaluate(
      async ({ fixtures, long }) => {
        const { createLocalRvcEngine } = await import('./engine.js')
        const api = createLocalRvcEngine({ mirrors: [], gpu: false, history: false })
        const files = fixtures.map(([k, a]) => new File([Uint8Array.from(a)], k))
        await api.importModels(files.slice(0, 2), { rightsConfirmed: true })
        const v = await api.importModels(files.slice(2), {
          rightsConfirmed: true,
          rate: 40000,
          encoder: 'hubert.onnx',
        })
        const rate = 40000,
          source = new AudioBuffer({
            numberOfChannels: 1,
            sampleRate: rate,
            length: (long ? 45 : 12) * rate + 57,
          })
        const x = source.getChannelData(0)
        for (let i = 0; i < x.length; i++)
          x[i] =
            Math.sin((2 * Math.PI * 220 * i) / rate) *
            0.15 *
            Math.min(1, i / 600, (x.length - i) / 600)
        const sha = async (a) =>
          [...new Uint8Array(await crypto.subtle.digest('SHA-256', a))]
            .map((v) => v.toString(16).padStart(2, '0'))
            .join('')
        window.probe = { api, source, sha, modelId: v.id }
        return {
          hash: await sha(x.buffer),
          rate,
          frames: source.length,
          seconds: source.duration,
          modelId: v.id,
          isolated: crossOriginIsolated,
          cores: navigator.hardwareConcurrency,
          deviceMemoryGB: navigator.deviceMemory ?? null,
        }
      },
      { fixtures, long },
    )
    assert.equal(input.isolated, false)
    const runs = []
    for (const pass of long ? ['cold'] : ['cold', 'repeat']) {
      const pid = host.process().pid
      const initial = readBytes(pid)
      let peak = initial,
        samples = 0,
        maxSamplingGapMs = 0,
        last = Date.now()
      const sequence = [],
        t0 = last
      const sample = () => {
        const t = Date.now()
        maxSamplingGapMs = Math.max(maxSamplingGapMs, t - last)
        last = t
        const one = readBytes(pid)
        if (one) {
          sequence.push([t - t0, one.bytes, one.processes])
          samples++
          if (!peak || one.bytes > peak.bytes) peak = one
        }
      }
      const timer = setInterval(sample, 80)
      let result
      try {
        result = await page.evaluate(async () => {
          const { api, source, sha, modelId } = window.probe
          const callbacks = {},
            spans = [],
            cache = [],
            backend = []
          let firstProgress = null,
            beat = performance.now(),
            maxDelay = 0,
            heap = performance.memory?.usedJSHeapSize ?? 0
          const update = () => {
            const now = performance.now()
            maxDelay = Math.max(maxDelay, now - beat - 32)
            beat = now
            heap = Math.max(heap, performance.memory?.usedJSHeapSize ?? 0)
          }
          const id = setInterval(update, 32)
          const start = performance.now()
          const { audio } = await api.convert({
            input: source,
            mode: 'voice',
            modelId,
            schedule: 'buffer',
            onProgress: (e) => {
              if (firstProgress === null) firstProgress = performance.now() - start
              spans.push([e.phase, performance.now() - start])
              callbacks[e.phase] = (callbacks[e.phase] ?? 0) + 1
              if (e.phase === 'resume') cache.push(e.detail)
              if (e.phase === 'backend') backend.push(e.detail)
            },
          })
          const ms = performance.now() - start
          clearInterval(id)
          update()
          const pcm = audio.getChannelData(0)
          window.probe.audio = audio
          return {
            ms,
            rtf: ms / 1000 / source.duration,
            rate: audio.sampleRate,
            frames: audio.length,
            channels: audio.numberOfChannels,
            hash: await sha(pcm.buffer),
            firstProgressMs: firstProgress,
            mainThreadMaxTimerDelayMs: maxDelay,
            mainJsHeapMaxBytes: heap || null,
            backend,
            cache,
            callbacks,
            spans,
          }
        })
      } finally {
        clearInterval(timer)
        sample()
      }
      assert.equal(result.frames, input.frames)
      assert.equal(result.rate, input.rate)
      assert.equal(result.channels, 1)
      runs.push({
        ...result,
        pass,
        rss: peak ? { initial, peak, samples, maxSamplingGapMs, sequence } : null,
      })
    }
    if (label !== 'P1' && label !== 'v2') {
      const file = await page.evaluate(async () => {
        const { api, audio } = window.probe
        const wav = await api.exportAudio(audio, 'wav')
        return await new Promise((ok, no) => {
          let r = new FileReader()
          r.onerror = no
          r.onload = () => ok(r.result.split(',')[1])
          r.readAsDataURL(wav)
        })
      })
      writeFileSync(
        join(evidence, long ? 'cross-window.wav' : 'comparison.wav'),
        Buffer.from(file, 'base64'),
      )
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(outbound, [])
    const result = {
      label,
      browser: browser.version(),
      firstControlMs,
      input,
      runs,
      errors,
      outbound,
    }
    await context.close()
    console.error(label, 'OK', runs.map((r) => r.ms.toFixed(1)).join(' / '), 'ms')
    return result
  } finally {
    await browser.close()
    await host.close()
    await server.close()
  }
}
