import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
const dir = 'evidence'
mkdirSync(dir, { recursive: true })
const fixtures = process.env.PROBES
const web = await preview({
  preview: { host: '127.0.0.1', port: 4386, strictPort: true },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
  ],
})
const url = 'http://127.0.0.1:4386'
const hashes = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 600,
      isMobile: width < 600,
      permissions: ['microphone'],
      reducedMotion: width < 600 ? 'reduce' : 'no-preference',
    })
    const errors = [],
      blocked = []
    p.on('pageerror', (e) => {
      console.log('PAGE', e.message)
      errors.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.log('console', m.text().slice(0, 250))
    })
    await p.route('**/*', (route) => {
      const u = route.request().url()
      if (!u.startsWith(url + '/') && !/^(blob|data):/.test(u)) {
        blocked.push(u)
        return route.abort()
      }
      return route.continue()
    })
    const loc = (s) => p.locator(s),
      click = (s) => loc(s).first().click(),
      button = (name) =>
        p.getByRole('button', { name, exact: true }).first().click()
    const snap = async (id) => {
      await p.screenshot({ path: dir + '/' + width + '-' + id + '.png' })
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        'horizontal overflow ' + id,
      )
    }
    const wait = async () => {
      await loc('.app:not(.busy)').waitFor({ timeout: 90000 })
      console.log(width, await loc('.feedback:visible').allTextContents())
    }
    const choose = async (files) => {
      await loc('dialog input[type=file]').setInputFiles(files)
      await wait()
    }
    function fixture(id) {
      return join(fixtures, id)
    }
    const download = async (label) => {
      const [d] = await Promise.all([
        p.waitForEvent('download', { timeout: 30000 }),
        button(label),
      ])
      const file = readFileSync(await d.path())
      await wait()
      return file
    }
    try {
      p.setDefaultTimeout(12000)
      await p.goto(url)
      await loc('.deck').waitFor()
      await p.waitForTimeout(550)
      await snap('studio')
      if (process.env.SHOTS) {
        await p.close()
        continue
      }
      if (width < 600) await click('.mobileVoice')
      await loc('.search input').fill('no-such-voice')
      assert.equal(await loc('.row').count(), 0)
      await loc('.search input').fill('Shiroko')
      assert.equal(await loc('.row').count(), 1)
      await click('.row button:last-child')
      await click('.row button:first-child')
      if (width < 600) await click('.mobileVoice')
      await click('aside button[title]')
      await loc('dialog form input').fill('Test selection')
      await click('dialog form button')
      await p.keyboard.press('Escape')
      await loc('.search input').fill('')
      await loc('.filters select').nth(1).selectOption('Test selection')
      assert.equal(await loc('.row').count(), 1)
      await click('.row button:first-child')
      await button('EN')
      await click('header button[title]')
      await snap('paper')
      await button('Text to speech')
      await loc('textarea').fill('你好，这是一段在浏览器里生成的测试语音。')
      await button('Synthesize')
      await wait()
      await loc('.wave').waitFor()
      await snap('voice')
      await click('.play')
      await p.waitForTimeout(180)
      await click('.play')
      await button('Convert locally')
      await wait()
      assert.match(await loc('main .feedback').innerText(), /MISSING/)
      await button('Mic')
      await button('Record')
      await p.waitForTimeout(500)
      await button('Pause')
      await button('Resume')
      await p.waitForTimeout(550)
      await button('Stop')
      await loc('.filename')
        .filter({ hasText: 'Microphone recording' })
        .waitFor()
      await button('File')
      const rate = 48000,
        n = rate * 5 + 137,
        b = Buffer.alloc(44 + n * 2)
      b.write('RIFF')
      b.writeUInt32LE(b.length - 8, 4)
      b.write('WAVEfmt ', 8)
      b.writeUInt32LE(16, 16)
      b.writeUInt16LE(1, 20)
      b.writeUInt16LE(1, 22)
      b.writeUInt32LE(rate, 24)
      b.writeUInt32LE(rate * 2, 28)
      b.writeUInt16LE(2, 32)
      b.writeUInt16LE(16, 34)
      b.write('data', 36)
      b.writeUInt32LE(n * 2, 40)
      for (let i = 0; i < n; i++)
        b.writeInt16LE(
          Math.round(2600 * Math.sin((2 * Math.PI * 220 * i) / rate)),
          44 + 2 * i,
        )
      await loc('main input[type=file]').setInputFiles({
        name: 'signal.wav',
        mimeType: 'audio/wav',
        buffer: b,
      })
      await wait()
      await button('+12')
      await loc('.ruler').press('ArrowLeft')
      assert.equal(await loc('.ruler').getAttribute('aria-valuenow'), '11')
      await click('summary')
      await loc('.knobs input').first().press('ArrowRight')
      await button('Models')
      await snap('models')
      if (fixtures) {
        await choose([fixture('Kim_Vocal_2.onnx')])
        assert.match(await loc('dialog .feedback').innerText(), /SHA-256/)
        const pending = new Promise((resolve) => {
          p.on('request', (r) => {
            if (r.url().endsWith('manifest.json')) resolve()
          })
        })
        await p.route('**/models/manifest.json', async (route) => {
          await new Promise((r) => setTimeout(r, 1500))
          await route.fulfill({ json: {} }).catch(() => {})
        })
        await loc('dialog input[type=url]').fill(url + '/')
        await button('Preload base models')
        await pending
        await button('Cancel')
        await wait()
        assert.match(await loc('dialog .feedback').innerText(), /Cancelled/)
        await loc('dialog input[type=url]').fill('')
        await choose(
          ['rmvpe.onnx', 'hubert.onnx', 'probe.onnx', 'retrieval.bin'].map(
            fixture,
          ),
        )
        await loc('dialog button[title]').click()
        await button('Auto tune')
        await wait()
        assert.match(await loc('main .feedback').innerText(), /220 Hz/)
        await button('Convert locally')
        await wait()
        await loc('.actions button:nth-child(2):enabled').waitFor()
        await snap('rendered')
        const wav = await download('WAV')
        assert.equal(wav.readUInt32LE(24), 40000)
        assert.equal((wav.length - 44) / 4, Math.round((n * 40000) / rate))
        const hash = createHash('sha256').update(wav).digest('hex')
        hashes.push(hash)
        console.log('contract WAV', width, hash)
        const mp3 = await download('MP3')
        assert.ok(mp3.length > 180000)
        await button('Models')
        const pack = await download('Export pack · probe')
        await choose({
          name: 'voice.zip',
          mimeType: 'application/zip',
          buffer: pack,
        })
        await loc('dialog button[title]').click()
        await button('Song')
        await button('Convert locally')
        await wait()
        assert.match(await loc('main .feedback').innerText(), /Kim_Vocal_2/)
        await button('Chorus')
        await button('Split last part')
        assert.equal(await loc('.segments select').count(), 2)
        await button('Models')
        await loc('dialog input[type=range]').press('End')
        await button('Confirm removal')
        await wait()
        assert.equal(await loc('dialog h3').innerText(), 'Storage · 0.00 MiB')
      }
      await p.keyboard.press('Escape')
      assert.deepEqual(errors, [])
      assert.deepEqual(blocked, [])
      console.log('PASS', width, height)
    } catch (e) {
      await p.screenshot({ path: dir + '/failure.png' })
      console.log((await loc('body').innerText()).slice(-950))
      throw e
    } finally {
      await p.close()
    }
  }
  if (hashes.length) assert.equal(hashes[0], hashes[1])
} finally {
  await browser.close()
  web.httpServer.close()
}
