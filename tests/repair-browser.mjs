import assert from 'node:assert/strict'
import { runUi, folder } from './ui-harness.mjs'
import { signal } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
const mobile = process.env.ONLY !== 'desktop'
const platform = mobile ? 'touch' : 'desk'
const output = await runUi(
  async ({ by, page, context, log, snap, idle }) => {
    const click = (el) => (mobile ? el.tap() : el.click())
    const fail = page.locator('.toast.error')
    const assertError = async (tag) => {
      await fail.waitFor({ timeout: 18000 })
      log.messages.push([tag, (await fail.innerText()).slice(0, 255)])
      console.log(log.messages.at(-1))
      await snap('repair-' + platform + '-' + tag)
      await by('repair').waitFor({ timeout: 3500 })
    }
    log.messages = []
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.grantPermissions([], { origin: new URL(page.url()).origin })
    await click(by('record'))
    await assertError('01-permission')
    await click(by('repair-import'))
    const file = signal(96000, 2.4, 171, 'High-rate input.wav')
    await by('audio-files').setInputFiles(file)
    await page.locator('.stats-strip').waitFor()
    await idle()
    const name = await page.locator('h1').innerText()
    assert.match(await page.locator('.audio-meta').innerText(), /96 kHz/)
    const empty = signal(44100, 0)
    const invalid = { ...file, name: 'Broken.wav', buffer: file.buffer.subarray(0, 100) }
    const unsupported = {
      name: 'Broken.ogg',
      mimeType: 'audio/ogg',
      buffer: Buffer.from('invalid stream'),
    }
    for (const [tag, value] of [
      ['02-empty', empty],
      ['03-broken', invalid],
      ['04-unsupported', unsupported],
    ]) {
      await by('audio-files').setInputFiles(value)
      await assertError(tag)
      assert.equal(await page.locator('h1').innerText(), name)
      await click(by('dismiss-notice'))
    }
    const partRequests = (log.pieces = [])
    let mode = 'corrupt'
    await context.route('**/palettes/**', async (r) => {
      const path = r.request().url().split('/').at(-1)
      partRequests.push([mode, path, Date.now()])
      if (!path.endsWith('.afm')) return r.fallback()
      if (mode === 'corrupt') return r.fulfill({ body: Buffer.alloc(6000), status: 200 })
      if (mode === 'rate')
        return r.fulfill({ body: 'Back off', status: 429, headers: { 'retry-after': '4' } })
      return r.fallback()
    })
    const tone = page.locator('[data-tone=aurora-lumen]')
    await click(tone)
    await click(by('approve-download'))
    await assertError('05-hash')
    assert.match(await fail.innerText(), /SHA-256/)
    assert.match(await fail.innerText(), /\.afm/)
    mode = 'rate'
    await click(by('repair'))
    await assertError('06-limited')
    assert.match(await fail.innerText(), /429/)
    const previous = partRequests.length
    assert(await by('repair').isDisabled())
    await page.waitForTimeout(1300)
    assert.equal(previous, partRequests.length)
    mode = 'normal'
    await page.waitForFunction(
      () => document.querySelector('[data-testid=repair]')?.disabled === false,
    )
    await click(by('repair'))
    await tone.filter({ hasText: '已选' }).waitFor({ timeout: 30000 })
    await idle()
    const gap =
      partRequests.find(([m]) => m === 'normal')[2] -
      partRequests.filter(([m]) => m === 'rate').at(-1)[2]
    assert(gap >= 3950)
    log.gap = gap
    assert.equal(await fail.count(), 0)
    await snap('repair-' + platform + '-07-ready')
    await click(by('quick-render'))
    await by('delivery').waitFor({ timeout: 54000 })
    await idle()
    assert.equal(await page.locator('h1').innerText(), name)
    log.complete = true
  },
  { mobile, port: mobile ? 4821 : 4822, camera: false },
)
writeFileSync(folder + '/repair-' + platform + '.json', JSON.stringify(output, null, 2) + '\n')
console.log('Recovered production UI', output.gap)
