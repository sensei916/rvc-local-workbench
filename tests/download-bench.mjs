import { createHash } from 'node:crypto'
import { createServer as http } from 'node:http'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const before = process.argv[2]
if (!before) throw Error('Usage: node tests/download-bench.mjs /path/to/baseline-checkout')
const ratio = process.env.BENCH_THROUGHPUT == 'shared' ? 'shared' : 'per-connection'
const parts = 24,
  partBytes = 2 * 2 ** 20,
  frameBytes = 128 * 2 ** 10
const payload = Array.from({ length: parts }, (_, i) => Buffer.alloc(partBytes, i))
const digest = (b) => createHash('sha256').update(b).digest('hex')
const key = 'sample.onnx'
const manifest = {
  [key]: {
    chunks: payload.map((_, i) => 'models/synthetic-' + i + '.bin'),
    chunkSha256: payload.map(digest),
    sha256: digest(Buffer.concat(payload)),
    totalSize: partBytes * parts,
  },
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function serve(root) {
  const vite = await createServer({
    root,
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    cacheDir: resolve(root, '.download-bench-cache'),
  })
  const counters = { active: 0, max: 0, hits: [], resumed: [] }
  let slot = 0
  const server = http((req, res) => {
    if (req.url === '/') {
      res.setHeader('Content-Type', 'text/html')
      return res.end('<!doctype html><title>Download fixture</title>')
    }
    if (req.url === '/download-bench-worker.mjs') {
      res.setHeader('Content-Type', 'text/javascript')
      return res.end(`
        import { download } from '/src/engine/assets/download.ts';
        download(['sample.onnx'], [location.origin + '/'], {}, {},
          progress => postMessage({progress}), async () => postMessage({complete:true}))
          .catch(e => postMessage({error:String(e)}));
      `)
    }
    if (req.url === '/models/manifest.json') {
      res.setHeader('Content-Type', 'application/json')
      return res.end(JSON.stringify(manifest))
    }
    const model = req.url?.match(/^\/models\/synthetic-(\d+)\.bin$/)
    if (!model) return vite.middlewares(req, res)
    const part = Number(model[1])
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Length', partBytes)
    res.setHeader('Content-Type', 'application/octet-stream')
    if (req.method === 'HEAD') return res.end()
    counters.hits.push(part)
    if (req.headers['x-vela-resume'] === '1') counters.resumed.push(part)
    counters.active++
    counters.max = Math.max(counters.max, counters.active)
    res.once('close', () => counters.active--)
    ;(async () => {
      await sleep(100)
      for (let i = 0; i < partBytes && !res.destroyed; i += frameBytes) {
        // Same payload and per-connection congestion window in both versions.
        // Optional shared bottleneck supplies one 128 KiB frame every 12 ms total.
        if (ratio === 'shared') {
          const now = Date.now()
          slot = Math.max(slot, now) + 12
          await sleep(slot - now)
        } else await sleep(12)
        if (!res.destroyed && !res.write(payload[part].subarray(i, i + frameBytes)))
          await new Promise((done) => {
            const release = () => {
              res.off('drain', release)
              res.off('close', release)
              done()
            }
            res.once('drain', release)
            res.once('close', release)
          })
      }
      if (!res.destroyed) res.end()
    })().catch((e) => res.destroy(e))
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    counters,
    async close() {
      server.closeAllConnections()
      await Promise.all([vite.close(), new Promise((r) => server.close(r))])
    },
  }
}
const baseline = await serve(resolve(before))
const current = await serve(process.cwd())
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const profiles = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
  },
}
async function prepare(which, profile) {
  const context = await browser.newContext(profiles[profile === 'metered' ? 'mobile' : profile])
  // Explicit network simulation, never a claim about device performance.
  await context.addInitScript(
    ({ profile }) => {
      const info = {
        hardwareConcurrency: 8,
        deviceMemory: 8,
        maxTouchPoints: profile === 'desktop' ? 0 : 5,
        connection: { effectiveType: '4g', saveData: profile === 'metered' },
        userAgentData: { mobile: profile !== 'desktop' },
      }
      for (const [k, v] of Object.entries(info))
        Object.defineProperty(navigator, k, { value: v, configurable: true })
    },
    { profile },
  )
  const page = await context.newPage()
  await page.goto(which.origin)
  await page.evaluate(
    async ({ digest }) => {
      const { download, inspectDownload, sha } = await import('/src/engine/assets/download.ts')
      globalThis.runDownload = async (abortAfter) => {
        const started = performance.now()
        const c = new AbortController()
        const report = { ok: false, code: null, first: null }
        try {
          await download(
            ['sample.onnx'],
            [location.origin + '/'],
            {},
            { signal: c.signal },
            (p) => {
              if (p > 0 && report.first === null) report.first = performance.now() - started
              if (abortAfter && p >= abortAfter) c.abort()
            },
            async (key, blob, expected) => {
              if (
                key !== 'sample.onnx' ||
                expected !== digest ||
                (await sha(await blob.arrayBuffer())) !== digest
              )
                throw Error('SHA mismatch')
              report.ok = true
            },
          )
        } catch (e) {
          report.code = e.name + ' ' + e.message
        }
        return { ...report, ms: Math.round(performance.now() - started) }
      }
      const info = await inspectDownload(['sample.onnx'], [location.origin + '/'], {}, {})
      if (!info.completeSize) throw Error('preflight')
    },
    { digest: manifest[key].sha256 },
  )
  assert.deepEqual(which.counters.hits, [])
  return { context, page }
}
async function cold(which, profile) {
  which.counters.max = 0
  which.counters.hits.length = 0
  const { context, page } = await prepare(which, profile)
  try {
    const info = await page.evaluate(() => runDownload())
    assert.ok(info.ok, JSON.stringify(info))
    assert.equal(which.counters.hits.length, parts)
    assert.equal(new Set(which.counters.hits).size, parts)
    return {
      ...info,
      effectiveMiBps: Math.round((((partBytes * parts) / 2 ** 20) * 100000) / info.ms) / 100,
      concurrency: which.counters.max,
    }
  } finally {
    await context.close()
  }
}
async function resume(which, hard = false) {
  which.counters.max = 0
  which.counters.hits.length = 0
  which.counters.resumed.length = 0
  const { context, page } = await prepare(which, 'mobile')
  try {
    if (hard) {
      await page.evaluate(
        () =>
          new Promise((resolve, reject) => {
            const worker = new Worker('/download-bench-worker.mjs', { type: 'module' })
            const timer = setTimeout(() => {
              worker.terminate()
              reject(Error('Worker cancel timeout'))
            }, 50000)
            worker.onerror = (e) => {
              clearTimeout(timer)
              worker.terminate()
              reject(Error(e.message))
            }
            worker.onmessage = ({ data }) => {
              if (data.progress >= 0.35 || data.error || data.complete) {
                clearTimeout(timer)
                worker.terminate()
                if (data.progress >= 0.35) resolve()
                else reject(Error(data.error || 'Worker unexpectedly finished'))
              }
            }
          }),
      )
    } else {
      const stopped = await page.evaluate(() => runDownload(0.25))
      assert.ok(stopped.code.startsWith('AbortError'), JSON.stringify(stopped))
    }
    // Tag requests on the new document. A terminated worker can still
    // have an in-flight request reach the server after cancellation.
    await page.setExtraHTTPHeaders({ 'X-Vela-Resume': '1' })
    // Document reload loses in-memory state; IndexedDB must retain verified pieces.
    await page.reload()
    const committed = await page.evaluate(async () => {
      const { existingDownloadPartKeys } = await import('/src/engine/assets/download-cache.ts')
      return Array.from(await existingDownloadPartKeys())
        .map((k) => Number(k.split('/')[1]))
        .sort((a, b) => a - b)
    })
    const elapsed = await page.evaluate(async (digest) => {
      const { download, sha } = await import('/src/engine/assets/download.ts')
      const start = performance.now()
      await download(
        ['sample.onnx'],
        [location.origin + '/'],
        {},
        {},
        () => {},
        async (_, data, hash) => {
          if (hash !== digest || (await sha(await data.arrayBuffer())) !== digest)
            throw Error('SHA mismatch')
        },
      )
      return Math.round(performance.now() - start)
    }, manifest[key].sha256)
    return {
      beforeCancelRequests: which.counters.hits.length - which.counters.resumed.length,
      committed,
      retry: which.counters.resumed.slice().sort((a, b) => a - b),
      retryChunks: which.counters.resumed.length,
      retryMs: elapsed,
    }
  } finally {
    await context.close()
  }
}
try {
  for (const profile of process.env.BENCH_MODE === 'resume'
    ? []
    : ['desktop', 'mobile', 'metered']) {
    const result = {
      profile,
      linkShape: ratio,
      bytes: manifest[key].totalSize,
      sha256: manifest[key].sha256,
      baseline: [],
      current: [],
    }
    for (
      let n = 0;
      n <
      (process.env.BENCH_ROUNDS ? Number(process.env.BENCH_ROUNDS) : ratio === 'shared' ? 1 : 3);
      n++
    ) {
      const order = n % 2 ? ['current', 'baseline'] : ['baseline', 'current']
      for (const version of order)
        result[version].push(await cold(version === 'baseline' ? baseline : current, profile))
    }
    assert.ok(
      result.current.every((x) => x.concurrency <= { desktop: 6, mobile: 4, metered: 2 }[profile]),
    )
    console.log(JSON.stringify(result))
  }
  if (ratio === 'per-connection') {
    const b = await resume(baseline),
      a = await resume(current)
    assert.ok(b.retryChunks <= parts - 6)
    assert.ok(a.retryChunks <= parts - 6)
    console.log(JSON.stringify({ resume: { baseline: b, current: a } }))
    const hardB = await resume(baseline, true),
      hardA = await resume(current, true)
    console.log(JSON.stringify({ workerTerminate: { baseline: hardB, current: hardA } }))
    // At 35% exactly nine of 24 verified pieces have been reported.
    // The old implementation could still have staging writes in progress.
    for (const sample of [a, hardA]) {
      assert.deepEqual(
        [...sample.committed, ...sample.retry].sort((a, b) => a - b),
        Array.from({ length: parts }, (_, i) => i),
      )
    }
    assert.ok(hardA.retryChunks <= parts - Math.ceil(parts * 0.35))
  }
} finally {
  await browser.close()
  await Promise.all([baseline.close(), current.close()])
}
