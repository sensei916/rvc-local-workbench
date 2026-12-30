// Actual 2.0 / 3.0 desktop UI import → mix → download on the same host.
// Only synthetic, untrained signals created here. No speech, song, RVC or network.
import { chromium } from 'playwright'
import { preview } from 'vite'
import {
  openSync,
  closeSync,
  writeSync,
  readSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  existsSync,
} from 'node:fs'
import { createHash } from 'node:crypto'
import { cpus, totalmem, arch, freemem, release } from 'node:os'
import { join, resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { readBytes } from './rss.mjs'
const e = process.env
const out = resolve(e.EVIDENCE || 'test-results'),
  dir = resolve(e.AURORA_PERF_CACHE || join(out, 'audio-work'))
mkdirSync(out, { recursive: true })
mkdirSync(dir, { recursive: true })
const summary = join(out, 'long-mixes.json')
const roots = { v2: resolve(e.BASELINE_DIST), v3: resolve(e.CURRENT_DIST || 'dist') }
const releases = Object.fromEntries(
  Object.entries(roots).map(([key, path]) => [
    key,
    JSON.parse(readFileSync(join(path, 'offline-assets.json'))).release,
  ]),
)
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
  releases,
  configuration: {
    input:
      '2 full-length overlapping mono PCM16 files, 44100 / 48000 Hz. Analytic sinusoidal calibration, slow amplitude variation and 25 ms fades.',
    path: 'Import both through the visible production file input (no model), wait for analysis, render via Studio, export native WAV. Default effects and master on each build. Select browser downloads on both versions (system picker is tested separately). Service worker blocked to isolate application memory.',
    measurement:
      'Fresh Chromium per trial, 1440×900, zh-CN, reduced motion, GPU disabled. 100 ms target Linux RSS samples of this Chromium process tree. Includes workers and shared pages, some shared pages counted several times. Long-task and rAF observations include the application while processing, not an interactive performance claim.',
    order:
      'Alternate v2→v3 / v3→v2 / v2→v3 at each paired duration. 60 and 600 seconds on v3 separately. No thermal controls or physical phone.',
  },
  rows: [],
  errors: [],
}
if (e.RESUME === '1' && existsSync(summary)) {
  const prev = JSON.parse(readFileSync(summary))
  assert.deepEqual(prev.releases, releases)
  assert.deepEqual(prev.machine, machine)
  for (const row of [...prev.rows, ...prev.errors]) {
    const disk = e.REGULAR_PROFILE === '1' || (row.seconds === 600 && e.PERSIST_600 === '1')
    if (row.profile)
      assert.equal(
        row.profile.startsWith('fresh regular'),
        disk,
        'Use a separate evidence directory for regular profile trials',
      )
  }
  record.rows = prev.rows
  record.errors = prev.errors
}
const save = () => writeFileSync(summary, JSON.stringify(record, null, 1) + '\n')
const tone = (seconds, rate) => {
  const frames = seconds * rate,
    path = join(dir, 'probe-' + seconds + '-' + rate + '.wav')
  const h = Buffer.alloc(44)
  h.write('RIFF')
  h.writeUInt32LE(36 + frames * 2, 4)
  h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20)
  h.writeUInt16LE(1, 22)
  h.writeUInt32LE(rate, 24)
  h.writeUInt32LE(2 * rate, 28)
  h.writeUInt16LE(2, 32)
  h.writeUInt16LE(16, 34)
  h.write('data', 36)
  h.writeUInt32LE(frames * 2, 40)
  const fd = openSync(path, 'w'),
    hash = createHash('sha256')
  const emit = (b) => {
    let n = 0
    while (n < b.length) n += writeSync(fd, b, n, b.length - n)
    hash.update(b)
  }
  try {
    emit(h)
    const a = Buffer.alloc(32768 * 2)
    const tau = 2 * Math.PI,
      f = rate === 44100 ? 211.7 : 317.1
    for (let i = 0; i < frames; i += 32768) {
      const count = Math.min(32768, frames - i)
      for (let j = 0; j < count; j++) {
        const t = (i + j) / rate
        const g = Math.min(1, t * 40, (seconds - t) * 40) * (0.75 + 0.25 * Math.sin(0.61 * t))
        const value =
          0.17 *
          g *
          (Math.sin(tau * f * t + 0.24 * Math.sin(0.47 * t)) + 0.13 * Math.sin(tau * 2.01 * f * t))
        a.writeInt16LE(Math.round(32767 * value), j * 2)
      }
      emit(a.subarray(0, count * 2))
    }
  } finally {
    closeSync(fd)
  }
  return {
    name: path.split('/').at(-1),
    rate,
    frames,
    channels: 1,
    bytes: 44 + frames * 2,
    hash: hash.digest('hex'),
  }
}
function analyze(path, seconds) {
  const fd = openSync(path, 'r')
  try {
    const h = Buffer.alloc(44)
    assert.equal(readSync(fd, h), 44)
    assert.equal(h.toString('ascii', 0, 4), 'RIFF')
    const channels = h.readUInt16LE(22),
      rate = h.readUInt32LE(24),
      bits = h.readUInt16LE(34),
      bytes = statSync(path).size
    assert.equal(rate, 48000)
    assert.equal(channels, 2)
    assert.equal(bits, 32)
    assert.equal(h.readUInt16LE(20), 3)
    const frames = rate * seconds
    assert.equal(h.readUInt32LE(40), frames * 8)
    assert.equal(bytes, 44 + frames * 8)
    const hash = createHash('sha256').update(h),
      b = Buffer.alloc(65536 * 8)
    let clips = 0,
      nonFinite = 0,
      peak = 0,
      jump = 0,
      pageJump = 0,
      sq = 0,
      maxAt = 0
    const prior = [0, 0]
    for (let i = 0; i < frames; i += 65536) {
      const len = Math.min(65536, frames - i)
      let n = 0
      while (n < len * 8) {
        const got = readSync(fd, b, n, len * 8 - n)
        assert(got > 0)
        n += got
      }
      hash.update(b.subarray(0, n))
      for (let j = 0; j < len * 2; j++) {
        const v = b.readFloatLE(j * 4)
        if (!Number.isFinite(v)) {
          nonFinite++
          continue
        }
        const delta = Math.abs(v - prior[j % 2])
        if (delta > jump) {
          jump = delta
          maxAt = i + (j >> 1)
        }
        if (i && j < 2) pageJump = Math.max(pageJump, delta)
        sq += v * v
        peak = Math.max(peak, Math.abs(v))
        prior[j % 2] = v
        if (Math.abs(v) >= 1) clips++
      }
    }
    return {
      channels,
      rate,
      bits,
      frames,
      bytes,
      hash: hash.digest('hex'),
      clips,
      nonFinite,
      peak,
      jump,
      pageJump,
      maxAt,
      rms: Math.sqrt(sq / (2 * frames)),
    }
  } finally {
    closeSync(fd)
  }
}
const stamp = () => Math.round(performance.now())
async function one(key, round, seconds, inputs) {
  const v3 = key === 'v3',
    root = roots[key],
    port = v3 ? 4846 : 4845,
    base = v3 ? '/studio-3/' : '/studio-next/'
  const url = 'http://127.0.0.1:' + port + base
  const tag = key + '-' + seconds + '-' + round
  const server = await preview({
    configFile: false,
    root: resolve(root, '..'),
    base,
    build: { outDir: root },
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
  let browser, page, timer, capacity
  // Chromium may abort even 1 KiB of data if TMPDIR contains a literal ..
  // path component. Canonicalize the test environment before launching it.
  if (e.TMPDIR) e.TMPDIR = resolve(e.TMPDIR)
  const disk = e.REGULAR_PROFILE === '1' || (seconds === 600 && e.PERSIST_600 === '1')
  // A system /tmp may be memory-backed. Keep this fresh regular profile and
  // its synthetic downloads on the chosen test volume. Never open a user profile.
  const scratch = disk ? mkdtempSync(join(dir, 'regular-profile-')) : undefined
  const log = {
    key,
    round,
    seconds,
    inputs,
    availableAtStart: freemem(),
    errors: [],
    outbound: [],
    rss: [],
    stages: {},
  }
  try {
    const launch = {
      executablePath: e.CHROME_PATH || undefined,
      args: [
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--enable-precise-memory-info',
        '--autoplay-policy=no-user-gesture-required',
      ],
    }
    const profile = {
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
      locale: 'zh-CN',
      serviceWorkers: 'block',
      acceptDownloads: true,
    }
    let context
    // Chromium's private origin may reject sustained OPFS writes below
    // navigator.storage.estimate(). A clean disk profile uses the normal quota.
    // The paired on-disk measurements and the private results are independent.
    if (disk) {
      const downloadsPath = join(scratch, 'downloads')
      mkdirSync(downloadsPath)
      context = await chromium.launchPersistentContext(join(scratch, 'data'), {
        ...launch,
        ...profile,
        downloadsPath,
      })
      browser = context.browser()
    } else {
      browser = await chromium.launch(launch)
      context = await browser.newContext(profile)
    }
    log.profile = disk
      ? 'fresh regular on-disk profile, automatically removed'
      : 'private temporary context'
    page = context.pages()[0] ?? (await context.newPage())
    const inspect = await context.newCDPSession(page)
    capacity = async () => {
      const { usage, quota, usageBreakdown, overrideActive } = await inspect.send(
        'Storage.getUsageAndQuota',
        { origin: new URL(url).origin },
      )
      const js = await page.evaluate(async () => {
        const { quota, usage } = await navigator.storage.estimate()
        return { quota, usage }
      })
      return { usage, quota, usageBreakdown, overrideActive, reportedToPage: js }
    }
    log.storage = {}
    log.browser = browser.version()
    const cdp = await browser.newBrowserCDPSession()
    const pid = (await cdp.send('SystemInfo.getProcessInfo')).processInfo.find(
      (x) => x.type === 'browser',
    ).id
    await cdp.detach()
    page.setDefaultTimeout(150000)
    page.on('pageerror', (err) => log.errors.push(String(err).slice(0, 250)))
    await context.route('**/*', (route) => {
      const r = route.request()
      if ((r.url().startsWith(url) || /^(blob|data):/.test(r.url())) && r.method() === 'GET')
        return route.continue()
      log.outbound.push(r.method() + ' ' + r.url().slice(0, 128))
      return route.abort()
    })
    const boot = stamp()
    await page.goto(url)
    const idle = () => page.locator('.resonance[data-inferring=false]').waitFor({ timeout: 720000 })
    const by = (id) => page.getByTestId(id)
    await idle()
    await page.evaluate(() => document.fonts.ready)
    log.firstReadyMs = stamp() - boot
    log.environment = await page.evaluate(() => ({
      isolated: crossOriginIsolated,
      memory: navigator.deviceMemory,
      cores: navigator.hardwareConcurrency,
      opfs: !!navigator.storage.getDirectory,
      wasm: !!WebAssembly,
    }))
    log.storage.start = await capacity()
    console.log(tag, log.profile, 'quota MiB', Math.floor(log.storage.start.quota / 1048576))
    const start = stamp()
    let stage = 'import',
      last = 0,
      maxGap = 0
    const sample = () => {
      const t = stamp() - start,
        rss = readBytes(pid)
      if (rss) {
        maxGap = Math.max(maxGap, t - last)
        last = t
        log.rss.push([t, rss.bytes, rss.processes, stage])
      }
    }
    function mark(next) {
      sample()
      log.stages[stage] = stamp() - start
      console.log(tag, stage, log.stages[stage] + ' ms elapsed')
      stage = next
    }
    sample()
    assert(log.rss.length, 'browser RSS unavailable')
    timer = setInterval(sample, 100)
    await page.evaluate(() => {
      const p = (window.auroraTest = { long: [], dt: [], heap: [] })
      const a = performance.now()
      let t = a
      const pulse = (now) => {
        const d = now - t
        if (d > 0) p.dt.push(d)
        t = now
        if (p.dt.length % 10 === 0) p.heap.push(performance.memory?.usedJSHeapSize ?? 0)
        p.next = requestAnimationFrame(pulse)
      }
      p.next = requestAnimationFrame(pulse)
      p.obs = new PerformanceObserver((list) => {
        for (const x of list.getEntries()) p.long.push([x.startTime - a, x.duration])
      })
      p.obs.observe({ type: 'longtask' })
    })
    await by('audio-files').setInputFiles(inputs.map((i) => join(dir, i.name)))
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.surface.studio .clip').length >= 2 ||
        document.querySelector('.repair-card,.toast.error'),
      null,
      { timeout: 720000, polling: 300 },
    )
    await idle()
    const problem = page.locator('.repair-card,.toast.error')
    if (await problem.count()) throw Error(await problem.last().innerText())
    assert.equal(await page.locator('.surface.studio .clip').count(), 2)
    mark('mix')
    log.storage.afterImport = await capacity()
    await by('render').click()
    const dbName = v3 ? 'vela-aurora-projects-v3' : 'vela-resonance-projects'
    await page.waitForFunction(
      async (name) => {
        if (document.querySelector('.repair-card,.toast.error')) return true
        return new Promise((resolve, reject) => {
          const r = indexedDB.open(name)
          r.onsuccess = () => {
            const db = r.result
            const req = db.transaction('jobs').objectStore('jobs').getAll()
            req.onsuccess = () => {
              db.close()
              resolve(
                req.result.some((x) => ['done', 'failed', 'paused', 'cancelled'].includes(x.state)),
              )
            }
            req.onerror = () => reject(req.error)
          }
          r.onerror = () => reject(r.error)
        })
      },
      dbName,
      { polling: 350, timeout: 900000 },
    )
    await idle()
    if (await problem.count()) throw Error(await problem.last().innerText())
    mark('export')
    log.storage.afterMix = await capacity()
    log.project = await page.evaluate(
      (name) =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open(name)
          r.onsuccess = () => {
            const db = r.result
            const tx = db.transaction(['jobs', 'index'])
            const j = tx.objectStore('jobs').getAll(),
              b = tx.objectStore('index').getAll()
            tx.oncomplete = () => {
              db.close()
              const job = j.result[0]
              const { project, result } = job
              resolve({
                state: job.state,
                error: job.error,
                input: project.sources.map((s) => ({
                  id: s.id,
                  rate: s.rate,
                  frames: s.length,
                  channels: s.channels,
                })),
                starts: project.tracks.map((l) => l.clips[0].at),
                tracks: project.tracks.length,
                rate: project.master.rate,
                master: result?.master,
                meter: result?.meter,
                stems: result?.stems.length,
                renderSeconds: result?.seconds,
                graph: result?.graph?.map((x) => [x.stage, x.hit]),
                backend: result?.raw?.map((r) => r.provider ?? 'dry'),
                cached: result?.cached,
                storage: b.result.map((x) => ({
                  storage: x.storage,
                  original: x.original,
                  size: x.size,
                })),
              })
            }
            tx.onerror = () => reject(tx.error)
          }
          r.onerror = () => reject(r.error)
        }),
      dbName,
    )
    assert.equal(log.project.state, 'done', log.project.error)
    assert.equal(log.project.tracks, 2)
    assert.deepEqual(
      log.project.input.map((s) => s.rate),
      [44100, 48000],
    )
    assert.equal(log.project.master.rate, 48000)
    assert.equal(log.project.master.length, seconds * 48000)
    await page.locator('.export-top').click()
    const choice = by('direct-write')
    log.destination = 'browser download'
    if (v3 && (await choice.count())) {
      await choice.uncheck()
      log.destination = 'browser download selected in Delivery'
      assert.equal(await choice.isChecked(), false)
    }
    const download = page.waitForEvent('download', { timeout: 180000 })
    await page.locator('[data-export=wav]').click()
    const d = await download
    assert.equal(await d.failure(), null)
    const file = await d.path()
    mark('analyze')
    clearInterval(timer)
    // Verify and retain the artifact even if a renderer is later terminated.
    log.maxGap = maxGap
    log.peak = Math.max(...log.rss.map((r) => r[1]))
    log.increment = log.peak - log.rss[0][1]
    if (round === 1) await d.saveAs(join(dir, tag + '.wav'))
    log.output = analyze(file, seconds)
    log.timing = await page.evaluate(() => {
      const { obs, next, long, dt, heap } = window.auroraTest
      obs.disconnect()
      cancelAnimationFrame(next)
      dt.sort((a, b) => a - b)
      return {
        longTasks: long,
        rafCount: dt.length,
        rafP95: dt[Math.floor(dt.length * 0.95)],
        rafP50: dt[Math.floor(dt.length * 0.5)],
        rafMax: dt.at(-1),
        jsHeapMax: Math.max(...heap),
      }
    })
    assert.equal(log.output.hash, log.project.master.id)
    assert.equal(log.output.nonFinite, 0)
    assert.equal(log.output.clips, 0)
    assert(
      log.output.jump < 0.08 && log.output.pageJump < 0.08,
      'unexpected discontinuity on smooth calibration signal',
    )
    assert.deepEqual(log.errors, [])
    assert.deepEqual(log.outbound, [])
    if (disk && seconds === 600) {
      await page.reload({ timeout: 120000 })
      await idle()
      await page.locator('[data-page-link=studio]').click()
      await page.locator('.surface.studio .clip').nth(1).waitFor()
      assert.equal(await page.locator('.surface.studio .clip').count(), 2)
      await page.locator('.export-top').click()
      await page.locator('[data-export=wav]:enabled').waitFor()
      log.reopened = { tracks: 2, masterAvailable: true }
    }
    log.passed = true
    await context.close()
    return log
  } catch (err) {
    log.failure = String(err).slice(0, 700)
    if (capacity) log.storage.atFailure = await capacity().catch(() => null)
    if (page)
      await page
        .screenshot({ path: join(out, 'failure-' + tag + '.png'), timeout: 8000 })
        .catch(() => {})
    throw Object.assign(err, { runLog: log })
  } finally {
    clearInterval(timer)
    await browser?.close().catch(() => {})
    if (scratch) rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
    await server.close()
  }
}

const durations = (e.DURATIONS || '45,60,180,600').split(',').map(Number)
for (const seconds of durations) {
  assert([45, 60, 180, 600].includes(seconds))
  const compare = [45, 180].includes(seconds)
  const rounds = compare ? Number(e.ROUNDS || 3) : 1
  const inputs = [tone(seconds, 44100), tone(seconds, 48000)]
  for (let round = 1; round <= rounds; round++) {
    for (const key of compare ? (round % 2 ? ['v2', 'v3'] : ['v3', 'v2']) : ['v3']) {
      if (e.VERSION && key !== e.VERSION) continue
      const prior = record.rows.find(
        (r) => r.key === key && r.round === round && r.seconds === seconds,
      )
      if (prior) {
        assert.deepEqual(prior.inputs, inputs)
        continue
      }
      try {
        const result = await one(key, round, seconds, inputs)
        record.rows.push(result)
        save()
        console.log(
          'OK',
          key,
          round,
          seconds,
          'peak MiB',
          Math.round(result.peak / 1048576),
          'frames',
          result.output.frames,
          'jump',
          result.output.jump,
          'rAF p95',
          result.timing.rafP95,
        )
      } catch (err) {
        record.errors.push(err.runLog ?? { key, round, seconds, failure: String(err) })
        save()
        console.error(
          key,
          round,
          seconds,
          String(err).slice(0, 650),
          err.stack?.split('\n').slice(-4),
        )
        process.exitCode = 1
        if (e.KEEP_GOING !== '1') process.exit(1)
      }
    }
  }
}
