import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runUi, folder } from './ui-harness.mjs'
import { sha, signal } from './ui-diagnostics.mjs'
import { loopbackTls } from './loopback-tls.mjs'
import { pair } from './paired-host.mjs'
import assert from 'node:assert/strict'
const root = process.env.CURRENT_DIST || 'dist'
const manifest = JSON.parse(readFileSync(join(root, 'offline-assets.json')))
const src = readFileSync('scripts/service-worker.js', 'utf8')
const index = Buffer.from(
  readFileSync(join(root, 'index.html'), 'utf8').replace(
    '<head>',
    '<head><meta name="upgrade-fixture" content="second">',
  ),
)
const entries = manifest.entries.map((e) =>
  e.name === 'index.html' ? { name: e.name, sha256: sha(index), bytes: index.length } : e,
)
const release = sha(JSON.stringify(entries) + src).slice(0, 22)
const next = JSON.stringify({ release, entries }, null, 2) + '\n'
const list = [
  ...entries,
  { name: 'offline-assets.json', bytes: Buffer.byteLength(next), sha256: sha(next) },
]
const sw =
  'const RELEASE=' +
  JSON.stringify(release) +
  '\nconst ENTRIES=' +
  JSON.stringify(list) +
  '\n' +
  src
let stage = 'damaged'
const steps = []
const tls = loopbackTls()
const host = await pair(4828, {
  tls,
  aurora: true,
  fixture({ scope, name, res }) {
    if (scope !== 'studio-3') return false
    function reply(type, body) {
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' })
      res.end(body)
      steps.push([stage, name])
      return true
    }
    if (name === 'licenses/index.html' && stage === 'damaged') {
      const damaged = readFileSync(join(root, name))
      damaged[0] ^= 1
      return reply('text/html', damaged)
    }
    if (stage === 'update') {
      if (name === 'sw.js') return reply('application/javascript', sw)
      if (name === 'index.html') return reply('text/html', index)
      if (name === 'offline-assets.json') return reply('application/json', next)
    }
    return false
  },
})
const url = host.base + 'studio-3/'
try {
  const result = await runUi(
    async ({ page, context, by, log, snap, idle }) => {
      await by('settings').click()
      const offline = by('offline-state')
      log.releases = [manifest.release, release]
      log.tls = await page.evaluate(() => isSecureContext)
      log.webglDisabled = await page.evaluate(
        () => !document.createElement('canvas').getContext('webgl2'),
      )
      assert(log.webglDisabled && log.tls)
      await page.waitForFunction(
        async () => !(await navigator.serviceWorker.getRegistration())?.installing,
        null,
        { timeout: 30000 },
      )
      await page.waitForTimeout(540)
      await snap('upgrade-01-bad')
      console.log('initial fallback', await page.locator('dialog .note').first().innerText())
      await offline.filter({ hasText: '未能' }).waitFor({ timeout: 12000 })
      assert(!(await page.evaluate(() => !!navigator.serviceWorker.controller)))
      assert.equal(
        (await page.evaluate(() => caches.keys())).filter((k) => k.startsWith('vela.aurora'))
          .length,
        0,
      )
      stage = 'verified'
      await by('check-offline').click()
      await offline.filter({ hasText: '已缓存' }).waitFor({ timeout: 90000 })
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await page.keyboard.press('Escape')
      await by('audio-files').setInputFiles(signal(44100, 1.9, 211, '升级期间编辑.wav'))
      await page.locator('.stats-strip').waitFor()
      await idle()
      await by('settings').click()
      const update = by('check-offline')
      await update.filter({ hasText: '检查应用更新' }).waitFor()
      await update.focus()
      await update.evaluate((el) => {
        el.addEventListener('click', (evt) => (window.requestedUpdate = evt.isTrusted), {
          once: true,
        })
      })
      await page.keyboard.down('Space')
      stage = 'update'
      await page.keyboard.up('Space')
      log.requestedUpdate = await page.evaluate(() => window.requestedUpdate === true)
      console.log('manual check', log.requestedUpdate)
      assert(log.requestedUpdate)
      await offline.filter({ hasText: '新版本待切换' }).waitFor({ timeout: 90000 })
      log.retained = await page.evaluate(async () => ({
        rendered: !!document.querySelector('meta[name=upgrade-fixture]'),
        cached: (await (await fetch('offline-assets.json')).json()).release,
        scopes: await caches.keys(),
        waiting: !!(await navigator.serviceWorker.getRegistration()).waiting,
      }))
      assert.equal(log.retained.rendered, false)
      assert.equal(log.retained.cached, manifest.release)
      assert.equal(log.retained.waiting, true)
      assert.equal(log.retained.scopes.length, 2)
      await snap('upgrade-02-pending')
      await page.keyboard.press('Escape')
      await page.goto(host.base + 'studio-next/')
      await page.waitForFunction(
        async (url) => {
          const r = await navigator.serviceWorker.getRegistration(url)
          return r?.active?.state === 'activated' && !r.waiting
        },
        url,
        { timeout: 50000 },
      )
      await context.setOffline(true)
      const res = await page.goto(url + '?view=quick#ready')
      assert(res.fromServiceWorker())
      await idle()
      await page.locator('.stats-strip').waitFor()
      await page.locator('.hero-audio h2').filter({ hasText: '升级期间编辑' }).waitFor()
      log.activated = await page.evaluate(async () => ({
        rendered: !!document.querySelector('meta[name=upgrade-fixture]'),
        cached: (await (await fetch('offline-assets.json')).json()).release,
        scopes: (await caches.keys()).filter((k) => k.startsWith('vela.aurora')),
        offline: !navigator.onLine,
      }))
      assert.equal(log.activated.cached, release)
      assert(log.activated.rendered && log.activated.offline)
      assert.equal(log.activated.scopes.length, 1)
      await snap('upgrade-03-restored')
      log.steps = steps
    },
    {
      port: 4828,
      externalUrl: host.base,
      loopbackCert: tls.trust,
      webgl: false,
      motion: 'no-preference',
    },
  )
  writeFileSync(folder + '/upgrade.json', JSON.stringify(result, null, 2) + '\n')
  console.log('HTTPS failed-install recovery, active client preservation and offline upgrade OK')
} finally {
  host.close()
}
