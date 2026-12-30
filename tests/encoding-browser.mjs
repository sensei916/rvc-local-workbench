// Inject failure only after the actual device advertises the target codec.
// A broken encoder must never be reported as damaged source audio.
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive, wav } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const result = await runUi(
  async (ctx) => {
    const { page, by, log, idle, snap } = ctx
    const x = signal(48000, 6.2, 169, '语音校准.wav')
    await by('audio-files').setInputFiles(x)
    await page.locator('.stats-strip').waitFor()
    await idle()
    await by('mix-original').click()
    await by('delivery').waitFor({ timeout: 60000 })
    await by('delivery').click()
    const video = page.locator('[data-export=webm]')
    await page.locator('[data-export=flac]:enabled').waitFor()
    assert(await video.isEnabled())
    const master = await receive(ctx, 'wav', 'interruption')
    log.master = master.hash
    let downloads = 0
    page.on('download', () => downloads++)
    await page.evaluate(() => {
      const standard = VideoEncoder.prototype.configure
      window.codecAttempts = 0
      VideoEncoder.prototype.configure = function (...args) {
        window.codecAttempts++
        if (window.codecAttempts < 8)
          throw new DOMException('Controlled encoder stop', 'EncodingError')
        return standard.apply(this, args)
      }
      window.restoreEncoder = () => {
        VideoEncoder.prototype.configure = standard
      }
    })
    await video.click()
    const card = page.locator('dialog .repair-card')
    await card.waitFor({ timeout: 14000 })
    await idle()
    log.failure = await card.innerText()
    log.attempts = await page.evaluate(() => window.codecAttempts)
    console.log(log.attempts, log.failure)
    assert(log.attempts > 0)
    await snap(process.env.BEFORE ? 'encoder-before' : 'encoder-recover')
    assert.match(log.failure, /编码/)
    assert.match(log.failure, /WebM/i)
    assert.match(log.failure, /查看导出格式/)
    assert.equal(downloads, 0)
    await page.evaluate(() => window.restoreEncoder())
    await by('repair').click()
    await video.waitFor()
    const image = page.locator('dialog input[accept^="image/png"]')
    await image.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.alloc(0) })
    await by('bad-cover').waitFor()
    await image.setInputFiles({
      name: 'damaged.png',
      mimeType: 'image/png',
      buffer: Buffer.from('not an image'),
    })
    await video.click()
    await by('bad-cover').waitFor()
    await idle()
    assert.match(await card.innerText(), /封面/)
    await by('remove-cover').click()
    await by('repair').click()
    await video.waitFor()
    await video.click()
    await by('cancel').click({ timeout: 14000 })
    await idle()
    assert.equal(downloads, 0)
    assert.equal(await card.count(), 0)
    const restored = await receive(ctx, 'project', 'interruption')
    const session = scanArchive(restored.b)
    assert.equal(session.bounce.master.id, master.hash)
    const next = await receive(ctx, 'wav', 'interruption-after')
    assert.equal(master.hash, next.hash)
    log.wav = wav(next.b, { frames: 297600, rate: 48000, bits: 32, channels: 2 })
    const recovered = await receive(ctx, 'webm', 'interruption')
    assert.equal(recovered.b.readUInt32BE(0), 0x1a45dfa3)
    log.video = { bytes: recovered.bytes, hash: recovered.hash, extension: recovered.type }
    log.after = next.hash
    await snap('encoder-recovered')
  },
  { port: 4852 },
)
writeFileSync(resolve(folder, 'encoder-recover.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result.video))
