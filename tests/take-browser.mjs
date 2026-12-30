import { runUi, folder } from './ui-harness.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const mobile = process.env.ONLY !== 'desktop'
const kind = mobile ? 'touch' : 'desk'
const result = await runUi(
  async ({ page, context, log, snap, goto, by, idle }) => {
    const wait = (ms) => page.waitForTimeout(ms)
    const click = (el) => (mobile ? el.tap() : el.click())
    const record = async () => {
      await click(by('record'))
      await page.waitForFunction(
        () => document.querySelector('[data-testid=stop-record]')?.disabled === false,
      )
    }
    const drafts = () =>
      page.evaluate(
        async () =>
          new Promise((resolve, reject) => {
            const r = indexedDB.open('vela-aurora-projects-v3')
            r.onsuccess = () => {
              const db = r.result,
                keys = db.transaction('scratch').objectStore('scratch').getAllKeys()
              keys.onsuccess = () => {
                resolve(keys.result.filter((k) => String(k).startsWith('take-')).length)
                db.close()
              }
              keys.onerror = () => reject(keys.error)
            }
          }),
      )
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await record()
    await wait(2100)
    log.during = await drafts()
    await snap('mic-' + kind + '-01-record')
    await page.reload()
    await idle()
    await goto('projects')
    console.log('persisted recording keys across reload', log.during, await drafts())
    await by('recover-take').waitFor({ timeout: 5500 })
    assert(log.during > 1)
    await snap('mic-' + kind + '-02-recover')
    await click(by('recover-take'))
    await page.locator('.stats-strip').waitFor()
    await idle()
    await page.waitForFunction(() =>
      document.querySelector('.hero-audio h2')?.textContent.includes('录音'),
    )
    log.recovered = await page.locator('.audio-meta').innerText()
    assert.equal(await drafts(), 0)
    await snap('mic-' + kind + '-03-restored')
    await goto('speech')
    await click(page.locator('.speech-mic button'))
    await by('stop-record').waitFor()
    await page.waitForFunction(
      () => document.querySelector('[data-testid=stop-record]')?.disabled === false,
    )
    const dialog = page.getByRole('dialog'),
      before = () => dialog.locator('.record-box h2').innerText()
    await click(dialog.getByRole('button', { name: '暂停', exact: true }))
    await wait(260)
    const paused = await before()
    await wait(360)
    assert.equal(await before(), paused)
    log.pausedAt = paused
    const select = by('record-device')
    log.devices = await select.locator('option').count()
    if (log.devices > 1) {
      await select.selectOption({ index: 1 })
      await wait(400)
      log.changedWhilePaused = (await before()) === paused
      assert(log.changedWhilePaused)
    }
    await click(dialog.getByRole('button', { name: '继续', exact: true }))
    await wait(620)
    await click(by('save-take'))
    await page.locator('dialog').waitFor({ state: 'hidden' })
    await goto('projects')
    await by('discard-take').waitFor()
    await click(by('discard-take'))
    await click(by('confirm-discard'))
    await by('discard-take').waitFor({ state: 'hidden' })
    assert.equal(await drafts(), 0)
    log.discarded = true
    await goto('speech')
    await click(page.locator('.speech-mic button'))
    await page.waitForFunction(
      () => document.querySelector('[data-testid=stop-record]')?.disabled === false,
    )
    await wait(260)
    await click(by('stop-record'))
    await page.locator('.surface.studio').waitFor()
    await idle()
    assert.equal(await drafts(), 0)
    log.finished = true
  },
  { mobile, port: mobile ? 4814 : 4815 },
)
writeFileSync(folder + '/mic-' + kind + '.json', JSON.stringify(result, null, 2) + '\n')
console.log('microphone OK', result.during, result.recovered, result.devices)
