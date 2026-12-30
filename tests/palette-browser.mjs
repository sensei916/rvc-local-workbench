import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive, wav } from './ui-diagnostics.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const catalog = JSON.parse(readFileSync('src/engine/palette/catalog.json'))
const mobile = process.env.ONLY === 'mobile'
const prefix = mobile ? 'touch-afm' : 'desk-afm'
const data = await runUi(
  async (ctx) => {
    const { page, context, by, idle, log, overflow, snap } = ctx
    const click = (target) => (mobile ? target.tap() : target.click())
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const tone = (id) => page.locator('[data-tone=aurora-' + id + ']')
    const approve = by('approve-download')
    const shots = (n) => snap(prefix + '-' + n)
    const active = async (id) => {
      await page
        .locator('[data-tone=aurora-' + id + '][aria-pressed=true]')
        .waitFor({ timeout: 16000 })
      await idle()
    }
    const installed = async (id) =>
      page.evaluate(
        (id) =>
          new Promise((resolve, reject) => {
            const r = indexedDB.open('vela-aurora-palettes-v3')
            r.onerror = () => reject(r.error)
            r.onsuccess = () => {
              const db = r.result
              const req = db
                .transaction('installed')
                .objectStore('installed')
                .get('aurora-' + id)
              req.onsuccess = () => {
                const x = req.result
                resolve(
                  x
                    ? { hash: x.hash, bytes: x.blob.size, trial: x.trial, algorithm: x.algorithm }
                    : null,
                )
                db.close()
              }
            }
          }),
        id,
      )
    const n = () => log.requests.palettes || 0
    const served = (log.completed = [])
    const slab = (log.latencyMs = 360)
    page.on('response', (res) => {
      if (res.url().includes('/palettes/')) served.push([res.url().split('/').at(-1), res.status()])
    })
    await context.route('**/palettes/**', async (route) => {
      await wait(slab)
      await route.fallback().catch(() => {})
    })
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await by('audio-files').setInputFiles(signal(40000, 3.2))
    await page.locator('.stats-strip').waitFor()
    await idle()
    await shots('01-loaded')
    await click(tone('lumen'))
    await approve.waitFor()
    assert.equal(n(), 0)
    await shots('02-consent')
    await click(page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }))
    await idle()
    assert.equal(n(), 0)
    log.declinedGET = n()
    await click(tone('lumen'))
    const at = performance.now()
    await click(approve)
    await page.waitForFunction(
      () => {
        const p = document.querySelector('.transfer progress')
        return p && p.value > 0 && p.value < 100
      },
      null,
      { timeout: 12000 },
    )
    await shots('03-download')
    await overflow('progress')
    await active('lumen')
    log.firstMs = performance.now() - at
    log.lumen = await installed('lumen')
    assert.equal(log.lumen.hash, catalog['aurora-lumen'].hash)
    assert.equal(log.lumen.trial.frames, 38400)
    assert(log.lumen.trial.delta > 0.01)
    assert.equal(served.filter(([k]) => k.startsWith('lumen')).length, 11)
    await shots('04-ready')
    await click(by('quick-render'))
    await by('delivery').waitFor({ timeout: 36000 })
    await idle()
    const proof = await page.locator('.side-card.success').innerText()
    assert.match(proof, /AFM1/)
    assert(!proof.includes('RVC'))
    await click(by('play'))
    await page
      .locator('[data-testid=play][title="暂停"],[data-testid=play][aria-label="暂停"]')
      .waitFor({ timeout: 4000 })
    await wait(340)
    await shots('05-play')
    await click(by('play'))
    await click(by('delivery'))
    await shots('06-export')
    const file = await receive(ctx, 'wav', prefix)
    log.output = {
      sha256: file.hash,
      ...wav(file.b, { rate: 48000, channels: 2, frames: 153600, bits: 32 }),
    }
    const p = scanArchive((await receive(ctx, 'project', prefix)).b)
    assert.equal(p.bounce.master.id, log.output.sha256)
    assert.equal(p.bounce.raw[0].voice, 'aurora-lumen')
    assert.equal(p.bounce.raw[0].vocal.rate, 48000)
    log.result = { engine: p.bounce.raw[0].provider, native: p.bounce.raw[0].vocal.id }
    await page.keyboard.press('Escape')
    await click(tone('amber'))
    await click(approve)
    await page.waitForFunction(
      () => {
        const p = document.querySelector('.transfer progress')
        return p && p.value > 12 && p.value < 100
      },
      null,
      { timeout: 12000 },
    )
    await click(by('cancel'))
    await idle()
    await tone('amber').filter({ hasText: '继续安装' }).waitFor({ timeout: 8000 })
    await shots('07-resume')
    assert.equal(await installed('amber'), null)
    const before = served.filter(([k]) => k.startsWith('amber'))
    assert(before.length > 0 && before.length < 11)
    await page.reload()
    await idle()
    await tone('amber').filter({ hasText: '继续安装' }).waitFor({ timeout: 8000 })
    await click(tone('amber'))
    await active('amber')
    log.amber = await installed('amber')
    assert.equal(log.amber.hash, catalog['aurora-amber'].hash)
    assert.equal(log.amber.trial.frames, 38400)
    const after = served.filter(([k]) => k.startsWith('amber'))
    log.reusedPieces = before.length - (after.length - 11)
    assert(log.reusedPieces > 0)
    assert.equal(new Set(after.map(([k]) => k)).size, 11)
    const prior = n()
    await click(tone('lumen'))
    await active('lumen')
    await click(by('quick-render'))
    await by('delivery').waitFor()
    await idle()
    assert.equal(n(), prior)
    log.installedGET = n() - prior
    await overflow('ready')
    await shots('08-cached')
  },
  { port: mobile ? 4795 : 4794, mobile, video: !!process.env.FILM },
)
writeFileSync(folder + '/' + prefix + '.json', JSON.stringify(data, null, 2) + '\n')
console.log(JSON.stringify(data))
