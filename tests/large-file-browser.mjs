// Chromium headless cannot choose a host file. Capture that real result
// without committing any file. Separately exercise the writer with a real
// OPFS handle in a fresh context and compare a second browser download.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive } from './ui-diagnostics.mjs'
const before = process.env.BEFORE === '1'
const report = await runUi(
  async (ctx) => {
    const { page, by, idle, log, snap, overflow } = ctx
    page.setDefaultTimeout(150000)
    const input = resolve(folder, 'large-input.wav')
    const duration = 90,
      rate = 48000
    writeFileSync(input, signal(rate, duration, 147).buffer)
    await by('audio-files').setInputFiles(input)
    await page.locator('.audio-meta').waitFor()
    await idle()
    await by('mix-original').click()
    await by('delivery').waitFor({ timeout: 300000 })
    await by('delivery').click()
    const wav = page.locator('[data-export=wav]')
    await wav.waitFor()
    const native = await page.evaluate(() => {
      const picker = window.showSaveFilePicker
      if (!picker) return false
      window.fileTest = { calls: [], route: 'native', writes: 0 }
      window.showSaveFilePicker = async (options) => {
        const row = { route: window.fileTest.route, activated: navigator.userActivation.isActive }
        window.fileTest.calls.push(row)
        if (row.route === 'native') {
          try {
            await picker.call(window, options)
            row.result = 'returned handle ignored'
          } catch (e) {
            row.result = e.name
          }
          throw new DOMException('Native test finished', 'AbortError')
        }
        if (row.route === 'cancel') throw new DOMException('Save cancelled', 'AbortError')
        const handle = await (
          await navigator.storage.getDirectory()
        ).getFileHandle('test-output.wav', { create: true })
        return {
          async createWritable() {
            const w = await handle.createWritable()
            return {
              write(b) {
                window.fileTest.writes++
                return w.write(b)
              },
              abort() {
                return w.abort()
              },
              async close() {
                await w.close()
                window.fileTest.closed = true
              },
            }
          },
        }
      }
      return true
    })
    assert(native)
    let downloads = 0
    page.on('download', () => downloads++)
    console.log('A08 · system picker availability', native)
    await wav.click()
    await page.waitForFunction(() => window.fileTest.calls[0]?.result, undefined, {
      timeout: 12000,
    })
    await idle()
    log.picker = await page.evaluate(() => window.fileTest)
    console.log('A08 · native picker', log.picker, downloads)
    await snap(before ? 'large-prior' : 'large-choice')
    if (before) {
      log.hasDownloadChoice = !!(await by('direct-write').count())
      writeFileSync(resolve(folder, 'large-before.json'), JSON.stringify(log, null, 2))
    }
    await by('direct-write').waitFor({ timeout: 3000 })
    assert(await by('direct-write').isChecked())
    await page.evaluate(() => (window.fileTest.route = 'cancel'))
    await wav.click()
    await idle()
    await by('save-cancelled').waitFor()
    assert.equal(downloads, 0)
    await overflow('cancel')
    await snap('large-cancelled')
    await page.evaluate(() => (window.fileTest.route = 'opfs'))
    await wav.click()
    await page.waitForFunction(() => window.fileTest.closed === true)
    await idle()
    log.picker = await page.evaluate(async () => {
      const file = await (
        await (await navigator.storage.getDirectory()).getFileHandle('test-output.wav')
      ).getFile()
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
      return {
        ...window.fileTest,
        size: file.size,
        sha256: [...new Uint8Array(digest)].map((c) => c.toString(16).padStart(2, '0')).join(''),
      }
    })
    assert.equal(log.picker.size, 44 + duration * rate * 8)
    assert.equal(log.picker.writes, Math.ceil(log.picker.size / 1048576))
    assert.equal(downloads, 0)
    await by('direct-write').uncheck()
    await snap('large-browser')
    // Cancel the worker after its first real chunk progress event, before
    // the file becomes available to the browser download manager.
    await page.evaluate(() => {
      window.firstVerified = new Promise((resolve) => {
        const watch = new MutationObserver(() => {
          const box = document.querySelector('dialog[open] .transfer')
          const bar = box?.querySelector('progress')
          const stop = document.querySelector('dialog[open] [data-testid=cancel]')
          if (!stop || !box?.textContent.includes('校验本机音频') || !bar?.value || bar.value >= 95)
            return
          const reading = { percent: bar.value, bytes: box.innerText }
          watch.disconnect()
          stop.click()
          resolve(reading)
        })
        watch.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          characterData: true,
        })
      })
    })
    await wav.click()
    await idle()
    log.checksumCancellation = await page.evaluate(() =>
      Promise.race([
        window.firstVerified,
        new Promise((resolve) => setTimeout(() => resolve(null), 800)),
      ]),
    )
    assert(log.checksumCancellation)
    assert.equal(downloads, 0)
    const d = await receive(ctx, 'wav', 'large')
    assert.equal(d.hash, log.picker.sha256)
    assert.equal(downloads, 1)
    assert.equal(await page.evaluate(() => window.fileTest.calls.length), 3)
    log.browser = { bytes: d.bytes, sha256: d.hash }
  },
  { port: 4850 },
)
writeFileSync(resolve(folder, 'large.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report.picker))
