import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const engine = process.env.BROWSER || 'firefox'
const id = 'platform-' + engine
const mobile = engine === 'webkit'
const result = await runUi(
  async (ctx) => {
    const { page, by, snap, overflow, goto, idle, log, context } = ctx
    const error = page.locator('.repair-card').last()
    async function check(el, timeout = 40000) {
      await Promise.race([el.waitFor({ timeout }), error.waitFor({ timeout })])
      if (await error.count()) throw Error(await error.innerText())
    }
    const click = (el) => (mobile ? el.tap() : el.click())
    await snap(id + '-01-start')
    await overflow('home')
    log.system = await page.evaluate(() => ({
      ua: navigator.userAgent,
      opfs: !!navigator.storage?.getDirectory,
      locks: !!navigator.locks,
      gpu: !!navigator.gpu,
      gl: !!document.createElement('canvas').getContext('webgl2'),
      sw: 'serviceWorker' in navigator,
      worker: 'Worker' in window,
      worklet: 'AudioWorkletNode' in window,
      secure: isSecureContext,
    }))
    console.log(log.system)
    log.privateBinary = await page.evaluate(async () => {
      return await new Promise((resolve, reject) => {
        const req = indexedDB.open('vela-aurora-projects-v3')
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction('scratch', 'readwrite')
          tx.onabort = () => {
            db.close()
            resolve(String(tx.error))
          }
          tx.oncomplete = () => {
            db.close()
            resolve('accepted')
          }
          try {
            tx.objectStore('scratch').put(new Blob(['aurora']), 'probe-format')
            tx.objectStore('scratch').delete('probe-format')
          } catch (e) {
            db.close()
            resolve(String(e))
          }
        }
        req.onerror = () => reject(req.error)
      })
    })
    await by('audio-files').setInputFiles(signal(44100, 2.5, 237, 'Cross browser source.wav'))
    await check(page.locator('.stats-strip'))
    await idle()
    await click(page.locator('[data-tone=aurora-amber]'))
    await click(by('approve-download'))
    await check(page.locator('[data-tone=aurora-amber][aria-pressed=true]'))
    await idle()
    await click(by('quick-render'))
    await check(by('delivery'), 80000)
    await idle()
    await snap(id + '-02-render')
    await click(by('play'))
    await page.waitForFunction(
      () =>
        Number(document.querySelector('.player input')?.value) > 0.02 ||
        document.querySelector('.repair-card'),
      null,
      { timeout: 15000 },
    )
    if (await error.count()) {
      log.playbackError = await error.innerText()
      assert.match(log.playbackError, /音频输出没有响应/)
      assert.equal(await by('repair').innerText(), '重试播放')
      await snap(id + '-02-output-unavailable')
      await by('dismiss-notice').click()
      log.playSec = 0
    } else {
      log.playSec = Number(await page.locator('.player input').inputValue())
      assert(log.playSec > 0)
      await click(by('play'))
    }
    await click(by('delivery'))
    const wav = await receive(ctx, 'wav', id)
    log.wav = { bytes: wav.bytes, sha256: wav.hash }
    const file = await receive(ctx, 'project', id)
    const saved = scanArchive(file.b)
    assert.equal(saved.bounce.master.length, 120000)
    assert.equal(saved.bounce.master.rate, 48000)
    log.frames = saved.bounce.master.length
    log.master = saved.bounce.master.id
    log.storage = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open('vela-aurora-projects-v3')
          r.onsuccess = () => {
            const d = r.result,
              q = d.transaction('index').objectStore('index').getAll()
            q.onsuccess = () => {
              d.close()
              resolve(q.result.map(({ storage, size }) => ({ storage, size })))
            }
            q.onerror = () => reject(q.error)
          }
          r.onerror = () => reject(r.error)
        }),
    )
    await page.keyboard.press('Escape')
    await goto('studio')
    await page.locator('.clip').first().waitFor()
    await overflow('studio')
    await snap(id + '-03-studio')
    await goto('quick')
    await by('settings').click()
    await page.waitForFunction(
      () => !document.querySelector('[data-testid=offline-state]')?.innerText.includes('正在校验'),
      null,
      { timeout: 100000 },
    )
    log.ready = await by('offline-state').innerText()
    log.controlled = await page.evaluate(() => !!navigator.serviceWorker?.controller)
    await page.keyboard.press('Escape')
    if (log.controlled) {
      // A stopped HTTP listener proves that test assets cannot be fetched
      // even on engines whose offline override blocks the navigation itself.
      await ctx.disableHost()
      log.hostStopped = true
      await context.setOffline(true)
      try {
        await page.reload()
      } catch (e) {
        if (engine !== 'firefox' || !String(e).includes('NS_ERROR_OFFLINE')) throw e
        log.overrideError = 'NS_ERROR_OFFLINE'
        await context.setOffline(false)
        await page.goto(ctx.url + '?view=quick#no-server')
      }
      await idle()
      await check(by('delivery'))
      log.offlineFlag = await page.evaluate(() => !navigator.onLine)
      log.offline = true
      assert.equal(await page.locator('.hero-audio h2').innerText(), 'Cross browser source')
    }
    console.log(log.browser, log.ready, log.frames, log.master, log.playSec, log.offline)
  },
  { engine, mobile, port: mobile ? 4830 : 4829, camera: false },
)
writeFileSync(folder + '/' + id + '.json', JSON.stringify(result, null, 2) + '\n')
