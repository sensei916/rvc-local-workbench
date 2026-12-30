import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive } from './ui-diagnostics.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const mobile = process.env.ONLY === 'mobile',
  prefix = 'resilience-' + (mobile ? 'touch' : 'desk')
const result = await runUi(
  async (ctx) => {
    const { page, context, by, snap, idle, log } = ctx
    const err = page.locator('.repair-card').last()
    const title = page.locator('.hero-audio h2')
    const job = page.locator('dialog .job').first()
    const close = async () => {
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({ state: 'detached' })
    }
    const press = (name) =>
      page.locator('dialog .jobs').getByRole('button', { name, exact: true }).click()
    const panel = () => by('jobs').first().click()
    const status = (state) =>
      page
        .locator('dialog .job[data-state=' + state + ']')
        .first()
        .waitFor({ timeout: 35000 })
    const ready = async () => {
      await idle()
      await title.filter({ hasText: '本机母带' }).waitFor()
    }
    const steps = (log.steps = [])
    const done = (step) => {
      steps.push(step)
      console.log(step)
    }
    await by('audio-files').setInputFiles(signal(48000, 2.33, 207, '本机母带.wav'))
    await ready()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    // Deliberately leave an output suspended with a pending resume(). This is
    // an injected OS failure. The retry uses Chromium's unmodified Web Audio.
    await page.evaluate(() => {
      const Real = window.AudioContext
      window.AudioContext = class extends Real {
        constructor(...args) {
          super(...args)
          void this.suspend()
          window.AudioContext = Real
        }
        resume() {
          return new Promise(() => {})
        }
      }
    })
    await by('play').click()
    await err.filter({ hasText: '音频输出没有响应' }).waitFor({ timeout: 13000 })
    await by('repair').click()
    await page.waitForFunction(() => Number(document.querySelector('.player input')?.value) > 0.05)
    log.afterRetry = Number(await page.locator('.player input').inputValue())
    await by('play').click()
    done('output stopped, retry advanced on a fresh audio context')
    // Trigger an uncaught exception in a real mix worker only, then exercise
    // resume through the production queue. No app hooks or fixture endpoints.
    const inject = async (mode) =>
      page.evaluate((mode) => {
        const Original = (window.originalForTest ??= window.Worker)
        window.Worker = class extends Original {
          constructor(url, options) {
            const fault =
              mode === 'loss'
                ? 'throw new Error("Vela test worker interrupted")'
                : mode === 'oom'
                  ? 'self.postMessage({error:"Error: MIX MEMORY"})'
                  : mode === 'quota'
                    ? 'self.postMessage({error:"QuotaExceededError: temporary test volume full"})'
                    : 'setTimeout(()=>self.postMessage({error:"timeout in test fixture"}),60000)'
            const source =
              'import ' +
              JSON.stringify(String(url)) +
              ';\nself.addEventListener("message",e=>{ if (e.data?.action==="mix") { e.stopImmediatePropagation(); ' +
              fault +
              ' } }, true)'
            const next = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
            super(next, options)
            this.addEventListener('message', () => URL.revokeObjectURL(next), { once: true })
            this.addEventListener('error', () => URL.revokeObjectURL(next), { once: true })
          }
        }
      }, mode)
    await inject('loss')
    await by('mix-original').click()
    await err.waitFor({ timeout: 30000 })
    log.loss = await err.innerText()
    assert.match(log.loss, /计算线程中断/)
    await by('repair').click()
    await status('paused')
    assert.match(await job.innerText(), /WORKER LOST/)
    await snap(prefix + '-01-lost')
    done('worker error pauses the job and exposes retry')
    await close()
    await context.setOffline(true)
    await page.reload()
    await ready()
    await panel()
    await status('paused')
    await inject('stall')
    await press('继续')
    await status('running')
    assert.equal(
      await page.locator('dialog').getByRole('button', { name: '暂停', exact: true }).count(),
      1,
    )
    await press('暂停')
    await status('paused')
    await press('继续')
    await status('running')
    await press('取消')
    await status('cancelled')
    done('offline restart, pause, resume and explicit cancellation')
    await inject('oom')
    await press('重试')
    await status('paused')
    await err.waitFor()
    log.oom = await err.innerText()
    assert.match(log.oom, /内存不足/)
    await snap(prefix + '-02-memory')
    await by('dismiss-notice').click()
    await press('继续排队')
    done('out of memory yields a held queue and a segmentation hint')
    await inject('quota')
    await press('继续')
    await status('paused')
    await err.waitFor()
    log.quota = await err.innerText()
    console.log('Quota message:', log.quota)
    assert.match(log.quota, /空间不足/)
    await by('dismiss-notice').click()
    await press('继续排队')
    await page.evaluate(() => {
      window.Worker = window.originalForTest
    })
    await press('继续')
    await status('done')
    await close()
    await idle()
    await by('delivery').click()
    const f = await receive(ctx, 'project', prefix)
    const saved = scanArchive(f.b)
    assert.equal(saved.bounce.master.length, 111840)
    log.master = saved.bounce.master.id
    log.input = saved.project.sources[0].id
    await close()
    done('storage exhaustion kept original and retry produced a verified archive')
    // Real Chromium origin quota limit on the temporary browser profile.
    const cdp = await context.newCDPSession(page)
    const origin = new URL(ctx.url).origin
    const { usage } = await cdp.send('Storage.getUsageAndQuota', { origin })
    log.quotaLimit = usage + 65536
    try {
      await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: log.quotaLimit })
      log.effectiveQuota = await cdp.send('Storage.getUsageAndQuota', { origin })
      log.estimate = await page.evaluate(() => navigator.storage.estimate())
      console.log('quota test', usage, log.quotaLimit, log.effectiveQuota.quota, log.estimate)
      await by('audio-files').setInputFiles(signal(48000, 37.35, 199, '容量边界.wav'))
      await err.waitFor({ timeout: 35000 })
      log.quotaPhysical = await err.innerText()
      console.log(log.quotaPhysical)
      assert.match(log.quotaPhysical, /空间不足/)
      await snap(prefix + '-03-storage')
      await ready()
    } finally {
      await cdp.send('Storage.overrideQuotaForOrigin', { origin })
      await cdp.detach()
    }
    await page.reload()
    await ready()
    await by('delivery').click()
    const after = scanArchive((await receive(ctx, 'project', prefix + '-reopened')).b)
    assert.equal(after.bounce.master.id, log.master)
    assert.equal(after.project.sources[0].id, log.input)
    done('browser origin storage quota reached and released, unchanged source and master')
  },
  { port: mobile ? 4832 : 4831, mobile, camera: false },
)
writeFileSync(folder + '/' + prefix + '.json', JSON.stringify(result, null, 2) + '\n')
