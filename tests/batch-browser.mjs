import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { runUi } from './ui-harness.mjs'
import { signal, sha } from './ui-diagnostics.mjs'
const result = await runUi(
  async (ctx) => {
    const { page, log, by, goto, idle, context } = ctx
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, {
      timeout: 60000,
    })
    await context.setOffline(true)
    log.clocks = await page.evaluate(async () => {
      const { localRvcEngine: e } = await import('./engine.js')
      const results = []
      for (const rate of [32000, 40000, 44100, 48000, 96000]) {
        const length = Math.round(rate * 0.61) + 53
        const a = new AudioBuffer({ length, numberOfChannels: 1, sampleRate: rate })
        const channel = a.getChannelData(0)
        for (let i = 0; i < length; i++)
          channel[i] = 0.16 * Math.sin((2 * Math.PI * 235 * i) / rate)
        const b = await e.decodeAudio(await e.exportEncoded(a, 'flac'))
        const x = b.getChannelData(0)
        let maxDelta = 0
        for (let j = 0; j < x.length; j++)
          maxDelta = Math.max(maxDelta, Math.abs(x[j] - channel[j]))
        results.push({ rate, decoded: b.sampleRate, length, decodedFrames: b.length, maxDelta })
      }
      return results
    })
    for (const c of log.clocks) {
      assert.equal(c.rate, c.decoded)
      assert.equal(c.length, c.decodedFrames)
      assert.ok(c.maxDelta <= 3e-7)
    }
    await by('audio-files').setInputFiles(signal(40000, 28.2, 225, '本机存储测试.wav'))
    await page.locator('.stats-strip').waitFor({ timeout: 70000 })
    await idle()
    await page.reload()
    await idle()
    await page
      .locator('.hero-audio h2')
      .filter({ hasText: '本机存储测试' })
      .waitFor({ timeout: 50000 })
    log.storage = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('vela-aurora-projects-v3')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      const req = db.transaction('index').objectStore('index').getAll()
      const rows = await new Promise((resolve, reject) => {
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      db.close()
      return rows.filter((x) => x.original).map(({ size, storage }) => ({ size, storage }))
    })
    assert.equal(log.storage[0].size, 28.2 * 40000 * 4 + 44)
    await goto('projects')
    const pane = page.locator('.queue-panel')
    await pane.getByRole('button', { name: '暂停后续任务' }).click()
    await by('batch-files').setInputFiles([
      signal(40000, 1.7, 220, 'A.wav'),
      { name: '错误输入.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(64) },
      signal(48000, 1.3, 265, 'B.wav'),
    ])
    await pane.locator('.job[data-state=queued]').nth(1).waitFor({ timeout: 60000 })
    await idle()
    assert.equal(await pane.locator('.job').count(), 2)
    await pane.getByTitle('优先', { exact: true }).first().click()
    await pane.getByRole('button', { name: '继续排队', exact: true }).click()
    await pane.locator('.job[data-state=done]').nth(1).waitFor({ timeout: 80000 })
    await idle()
    const pending = page.waitForEvent('download', { timeout: 40000 })
    await pane.getByRole('button', { name: '批量导出', exact: true }).click()
    const download = await pending
    const data = unzipSync((await import('node:fs')).readFileSync(await download.path()))
    const manifest = JSON.parse(new TextDecoder().decode(data['masters.json']))
    assert.equal(manifest.length, 2)
    for (const item of manifest) {
      const file = Buffer.from(data[item.file])
      assert.equal(sha(file), item.sha256)
      assert.equal(file.readUInt32LE(24), item.sampleRate)
      assert.equal(file.readUInt32LE(40) / file.readUInt16LE(32), item.frames)
    }
    assert.deepEqual(manifest.map((x) => x.sampleRate).sort(), [40000, 48000])
    log.batch = { valid: 2, invalid: 1, heldUntilReleased: true, manifest }
    await page.reload()
    await idle()
    await goto('projects')
    await page.locator('.queue-panel .job[data-state=done]').nth(1).waitFor()
    log.queueRestored = true
  },
  { port: 4789 },
)
console.log(JSON.stringify(result, null, 2))
