// Same browser, viewport, private test profile, signal, API and backend on both builds.
// Optional Linux-only RSS sampling is limited to this Playwright browser and its children.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const env = process.env,
  base = '/studio-next/'
const engineOnly = env.ENGINE_ONLY === '1'
const probes = env.PROBES,
  evidence = resolve(env.EVIDENCE || 'test-results')
if (!env.BASELINE_DIST || !probes)
  throw Error('Set BASELINE_DIST to a built vela-p1/dist and PROBES to tests/fixtures.py output.')
mkdirSync(evidence, { recursive: true })
const fixtures = ['rmvpe.onnx', 'hubert.onnx', 'probe.onnx', 'retrieval.bin'].map((k) => [
  k,
  [...readFileSync(join(probes, k))],
])
const pins = Object.fromEntries(
  fixtures.map(([k, a]) => [k, createHash('sha256').update(Buffer.from(a)).digest('hex')]),
)
function readBytes(root) {
  try {
    // PID namespaces may not expose /proc/.../children. Build the parent
    // map from process IDs and sum RSS for our own launch subtree only.
    const pp = new Map()
    for (const id of readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
      try {
        const line = readFileSync('/proc/' + id + '/stat', 'utf8')
        const parent = line.slice(line.lastIndexOf(')') + 2).split(' ')[1]
        if (!pp.has(parent)) pp.set(parent, [])
        pp.get(parent).push(id)
      } catch {}
    }
    const seen = new Set()
    function sum(pid) {
      if (seen.has(pid)) return 0
      seen.add(pid)
      let value = 0
      try {
        value =
          Number(
            readFileSync('/proc/' + pid + '/status', 'utf8').match(/^VmRSS:\s+(\d+)\s+kB/m)?.[1] ||
              0,
          ) * 1024
      } catch {}
      return (pp.get(pid) || []).reduce((n, id) => n + sum(id), value)
    }
    const value = sum(String(root))
    return value ? { bytes: value, processes: seen.size } : null
  } catch {
    return null
  }
}
async function measure(label, dir, port, long = false) {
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
      const sample = () => {
        const t = Date.now()
        maxSamplingGapMs = Math.max(maxSamplingGapMs, t - last)
        last = t
        const one = readBytes(pid)
        if (one) {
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
          }
        })
      } finally {
        clearInterval(timer)
      }
      assert.equal(result.frames, input.frames)
      assert.equal(result.rate, input.rate)
      assert.equal(result.channels, 1)
      runs.push({
        ...result,
        pass,
        rss: peak ? { initial, peak, samples, maxSamplingGapMs } : null,
      })
    }
    if (label !== 'P1') {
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
