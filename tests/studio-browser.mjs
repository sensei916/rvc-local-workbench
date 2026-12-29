import assert from 'node:assert/strict'
import { runUi } from './ui-harness.mjs'
import { signal, receive, scanArchive, wav } from './ui-diagnostics.mjs'
for (const mobile of [false, true]) {
  if (process.env.ONLY && process.env.ONLY !== (mobile ? 'mobile' : 'desktop')) continue
  const result = await runUi(
    async (ctx) => {
      const { page, goto, log, by, overflow, idle } = ctx
      const click = async (el) => (mobile ? el.tap() : el.click())
      await overflow('quick')
      await by('audio-files').setInputFiles(signal(40000, 3.2))
      await page.locator('.stats-strip').waitFor()
      await idle()
      assert.match(await page.locator('.audio-meta').innerText(), /40 kHz/)
      await overflow('loaded')
      await click(by('pick'))
      await page.locator('dialog input[placeholder]').fill('阿罗娜')
      await click(page.locator('dialog .shelf-row .lib-entry').first())
      await page.locator('.data-grid').waitFor()
      assert.ok((await page.locator('.status-note').innerText()).includes('待授权'))
      await page.keyboard.press('Escape')
      await goto('duet')
      await overflow('duet')
      const clips = page.locator('.clip')
      const rect = await clips.first().boundingBox()
      if (mobile) await page.touchscreen.tap(rect.x + rect.width * 0.46, rect.y + 24)
      else await page.mouse.click(rect.x + rect.width * 0.46, rect.y + 24)
      await click(by('split'))
      await clips.nth(1).waitFor()
      assert.equal(await page.locator('.fade').count(), 2)
      await click(page.getByTitle('撤销', { exact: true }))
      assert.equal(await clips.count(), 1)
      await click(page.getByTitle('重做', { exact: true }))
      assert.equal(await clips.count(), 2)
      if (mobile) {
        await click(page.locator('.multi-mode'))
        await click(page.locator('.clip:not(.selected)').first())
        assert.equal(await page.locator('.clip.selected').count(), 2)
        await click(page.locator('.multi-mode'))
        await click(page.locator('.timeline-foot button').last())
      }
      const inspector = page.locator(mobile ? 'dialog .inspector' : '.desktop-inspector .inspector')
      await inspector.locator('[data-testid=inspector-track]').click()
      await inspector.getByRole('switch', { name: '高通滤波' }).click()
      await inspector.locator('[data-testid=inspector-clip]').click()
      if (mobile) await page.keyboard.press('Escape')
      await goto('studio')
      await overflow('studio')
      await click(by('theme'))
      await page.locator('html.dark').waitFor()
      await click(by('play'))
      await page.locator('[data-testid=play][title=暂停]').waitFor({ timeout: 45000 })
      await page.waitForTimeout(240)
      await click(by('play'))
      log.cursorSec = Number(await page.locator('.player input').inputValue())
      assert.ok(log.cursorSec > 0)
      await click(by('render'))
      await by('open-delivery').waitFor({ timeout: 65000 })
      await click(by('open-delivery'))
      await page.locator('.exports').waitFor()
      await overflow('delivery')
      const prefix = mobile ? 'touch' : 'desk'
      log.outputs = {}
      for (const k of ['wav', 'wav24', 'stems', 'project']) {
        const file = await receive(ctx, k, prefix)
        log.outputs[k] = { size: file.bytes, sha256: file.hash }
        if (k.startsWith('wav'))
          log.outputs[k].info = wav(file.b, {
            rate: 40000,
            channels: 2,
            frames: 128000,
            bits: k === 'wav' ? 32 : 24,
          })
        if (k === 'stems') assert.equal(scanArchive(file.b).length, 1)
        if (k === 'project') {
          const s = scanArchive(file.b)
          assert.equal(s.bounce.master.id, log.outputs.wav.sha256)
          assert.equal(s.project.tracks[0].clips.length, 2)
          assert.ok(s.project.tracks[0].fx.on.includes('hp'))
          log.meter = s.bounce.meter
          await page.keyboard.press('Escape')
          await by('zip-file').setInputFiles(file.path)
          await page.locator('.title-btn').filter({ hasText: '副本' }).waitFor({ timeout: 25000 })
          await idle()
        }
      }
      await page.waitForTimeout(420)
      await page.reload()
      await idle()
      await page.locator('h1').filter({ hasText: '副本' }).waitFor()
      await goto('studio')
      assert.equal(await page.locator('.clip').count(), 2)
      log.roundtrip = true
      for (const s of ['models', 'projects', 'speech']) {
        await goto(s)
        await overflow(s)
      }
      await by('settings').click()
      await by('lang').click()
      await page.keyboard.press('Escape')
      await goto('studio')
      await overflow('studio-en')
      await goto('models')
      await overflow('models-en')
    },
    { mobile, port: 4766 },
  )
  console.log(JSON.stringify(result))
}
