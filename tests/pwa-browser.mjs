import assert from 'node:assert/strict'
import { runUi } from './ui-harness.mjs'
import { signal, receive } from './ui-diagnostics.mjs'
const log = await runUi(
  async (ctx) => {
    const { page, context, log, goto, by, idle } = ctx
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, {
      timeout: 60000,
    })
    log.offlineManifest = await page.evaluate(async () => {
      const manifest = await (await fetch('offline-assets.json')).json()
      const cache = await caches.open(
        (await caches.keys()).find((k) => k.endsWith(manifest.release)),
      )
      return {
        release: manifest.release,
        count: (await cache.keys()).length,
        expected: manifest.entries.filter((e) => !e.name.startsWith('palettes/')).length + 1,
        forbidden: (await cache.keys())
          .map((r) => r.url)
          .filter((s) => /\.(?:onnx|bin|wav|mp3|zip|pth|afm)/.test(s)),
      }
    })
    assert.equal(log.offlineManifest.count, log.offlineManifest.expected)
    assert.deepEqual(log.offlineManifest.forbidden, [])
    await context.setOffline(true)
    await page.reload()
    await idle()
    log.offline = await page.evaluate(() => !navigator.onLine)
    assert.ok(log.offline)
    await by('record').tap()
    const stop = by('stop-record')
    await page.waitForFunction(
      () => document.querySelector('[data-testid=stop-record]')?.disabled === false,
    )
    await page.waitForTimeout(470)
    await page.locator('dialog').getByRole('button', { name: '暂停', exact: true }).tap()
    await page.locator('dialog').getByRole('button', { name: '继续', exact: true }).tap()
    await page.waitForTimeout(350)
    await stop.tap()
    await page.locator('.audio-meta').waitFor()
    log.audioWorklet = await page.locator('.audio-meta').innerText()
    await goto('speech')
    await page.locator('textarea').fill('本地语音测试。')
    await by('speak').tap()
    await page.locator('.lane-head').nth(1).waitFor({ timeout: 50000 })
    await idle()
    log.speech = await page.locator('.track-title').allInnerTexts()
    await goto('quick')
    await by('audio-files').setInputFiles(signal(48000, 1.6, 210, '编码测试.wav'))
    await page.locator('.hero-audio h2').filter({ hasText: '编码测试' }).waitFor()
    await idle()
    await by('mix-original').tap()
    await by('delivery').waitFor({ timeout: 40000 })
    await by('delivery').tap()
    await page.locator('[data-export=flac]:enabled').waitFor()
    log.formats = {}
    for (const key of ['wav', 'wav24', 'wav16', 'mp3', 'opus', 'flac', 'webm', 'mp4']) {
      const el = page.locator('[data-export=' + key + ']')
      if (!(await el.isEnabled())) {
        log.formats[key] = { supported: false }
        continue
      }
      const f = await receive(ctx, key, 'codec')
      log.formats[key] = { supported: true, bytes: f.bytes, sha256: f.hash, extension: f.type }
    }
    await page.keyboard.press('Escape')
    log.reloadHashes = []
    for (let i = 0; i < 3; i++) {
      await page.reload()
      await idle()
      await page.locator('.hero-audio h2').filter({ hasText: '编码测试' }).waitFor()
      assert.equal(await page.evaluate(() => navigator.onLine), false)
      await by('delivery').tap()
      const saved = await receive(ctx, 'wav', 'reopened')
      assert.equal(saved.hash, log.formats.wav.sha256)
      log.reloadHashes.push(saved.hash)
      await page.keyboard.press('Escape')
    }
    log.reopen = true
  },
  { mobile: true, port: 4782, externalUrl: process.env.VELA_LOCAL_URL },
)
console.log(JSON.stringify(log, null, 2))
