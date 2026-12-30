// Measure actual pixels inside the glass control. Computed CSS alone misses
// WebGL reflections and the camera fallback. The tone sampled is the median
// button face after a small inset to exclude the rim and glyphs at the edge.
import { runUi, folder } from './ui-harness.mjs'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const mobile = process.env.ONLY === 'mobile'
const kind = mobile ? 'touch' : 'desk'
const tag = 'contrast-' + kind
const log = await runUi(
  async ({ by, page, snap, log }) => {
    const button = by('record')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const results = (log.samples = [])
    log.release = await page.evaluate(
      async () => (await (await fetch('offline-assets.json')).json()).release,
    )
    for (const dark of [false, true]) {
      if (dark) await by('theme').click()
      for (const mode of mobile ? ['normal', 'reduced'] : ['normal', 'hover', 'reduced']) {
        if (mode === 'hover') await button.hover()
        if (mode === 'reduced') {
          if (!mobile) await page.mouse.move(6, 6)
          await page.emulateMedia({ reducedMotion: 'reduce' })
        }
        await page.waitForTimeout(580)
        const r = await button.boundingBox()
        assert.ok(r)
        const screenshot = await page.screenshot({ clip: r })
        const data = await button.evaluate(
          async (el, url) => {
            const image = new Image()
            image.src = url
            await image.decode()
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth
            canvas.height = image.naturalHeight
            const c = canvas.getContext('2d')
            c.drawImage(image, 0, 0)
            const data = c.getImageData(10, 8, canvas.width - 20, canvas.height - 16).data
            const luma = (r, g, b) => {
              const [red, green, blue] = [r, g, b]
                .map((s) => s / 255)
                .map((u) => (u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4)))
              return red * 0.2126 + green * 0.7152 + blue * 0.0722
            }
            const samples = []
            for (let i = 0; i < data.length; i += 4)
              samples.push(luma(data[i], data[i + 1], data[i + 2]))
            samples.sort((a, b) => a - b)
            const bg = samples[Math.floor(samples.length * 0.5)]
            const text = getComputedStyle(el.querySelector('span')).color
            const fg = luma(...text.match(/\d+/g).map(Number))
            return {
              bg,
              fg,
              text,
              ratio: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05),
              canvas: !!el.querySelector('canvas'),
              dark: document.documentElement.classList.contains('dark'),
            }
          },
          'data:image/png;base64,' + screenshot.toString('base64'),
        )
        assert.equal(data.dark, dark)
        results.push({ mode, ...data })
        console.log(tag, dark, mode, data.ratio.toFixed(2), data.canvas)
        if (!dark && mode === 'normal') await snap(tag + '-home')
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' })
    }
    writeFileSync(join(folder, tag + '.json'), JSON.stringify(log, null, 2) + '\n')
    assert.ok(
      results.every((s) => s.ratio >= 4.5),
      'insufficient contrast for the microphone label',
    )
  },
  { port: mobile ? 4862 : 4861, mobile, motion: 'no-preference' },
)
assert(log.asserted)
