import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const mobile = process.env.ONLY === 'mobile',
  name = 'gesture-' + (mobile ? 'touch' : 'desk')
const result = await runUi(
  async (ctx) => {
    const { page, by, context, log, idle, goto, snap, overflow } = ctx
    const close = async () => {
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({ state: 'detached' })
    }
    const clip = page.locator('.clip').first()
    const region = page.locator('.arranger')
    const read = () =>
      clip.evaluate((el) => ({
        width: parseFloat(el.style.width),
        left: parseFloat(el.style.left),
      }))
    const settle = () =>
      page.evaluate(
        () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))),
      )
    page.setDefaultTimeout(15000)
    await page.addInitScript(() => {
      window.contexts = []
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        const value = orig.call(this, kind, ...args)
        if (kind === 'webgl2' && value && !window.contexts.includes(value))
          window.contexts.push(value)
        return value
      }
    })
    await page.reload()
    await idle()
    await page.evaluate(() => document.fonts.ready)
    await settle()
    log.graphics = await page.evaluate(() => {
      const live = window.contexts.filter((c) => !c.isContextLost())
      return {
        seen: window.contexts.length,
        active: live.length,
        renderers: live.map((gl) => {
          const ext = gl.getExtension('WEBGL_debug_renderer_info')
          return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
        }),
        lowMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      }
    })
    console.log('Graphics', log.graphics)
    await by('audio-files').setInputFiles(signal(44100, 6.5, 241, '双指定位.wav'))
    await page.locator('.stats-strip').waitFor()
    await idle()
    await goto('studio')
    await clip.waitFor()
    await clip.scrollIntoViewIfNeeded()
    await settle()
    await overflow('start')
    log.before = await read()
    if (mobile) {
      const box = await clip.boundingBox(),
        view = await region.boundingBox()
      const end = Math.min(view.x + view.width, box.x + box.width)
      const x = (box.x + end) / 2,
        y = box.y + box.height / 2
      const spread = (end - box.x) / 2
      console.log('touch', x, y, spread, box.width)
      const cdp = await context.newCDPSession(page)
      const send = (type, d) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: d
            ? [
                { x: x + spread * d, y, id: 1, radiusX: 2, radiusY: 2 },
                { x: x - spread * d, y, id: 2, radiusX: 2, radiusY: 2 },
              ]
            : [],
        })
      await send('touchStart', 0.23)
      for (let i = 0; i < 10; i++) await send('touchMove', 0.27 + 0.053 * i)
      await send('touchEnd')
      await cdp.detach()
    } else {
      await region.hover()
      await page.keyboard.down('Control')
      await page.mouse.wheel(0, -180)
      await page.keyboard.up('Control')
      await page.waitForTimeout(350)
    }
    await settle()
    log.zoomed = await read()
    console.log(log.before, log.zoomed)
    await snap(name + '-01-zoom')
    assert(log.zoomed.width > 1.3 * log.before.width)
    assert.equal(log.zoomed.left, log.before.left, 'zoom must not also move or trim the clip')
    log.scroll = await region.evaluate((el) => el.scrollLeft)
    assert(log.scroll > 0)
    await region.evaluate((el) => {
      el.scrollLeft = 0
    })
    await settle()
    await clip.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Shift+ArrowRight')
    await settle()
    log.nudged = await read()
    assert(log.nudged.left > 0)
    await page.keyboard.press('Control+z')
    await settle()
    assert.equal((await read()).left, 0)
    await page.keyboard.press('Control+Shift+z')
    await settle()
    assert.equal((await read()).left, log.nudged.left)
    await page.keyboard.press('Control+z')
    await page.keyboard.press('m')
    await page.keyboard.press('l')
    await page.locator('.marker-pin').waitFor()
    await page.keyboard.press('Control+s')
    await page.getByText('恢复点已保存', { exact: true }).waitFor()
    await page.locator('.export-top').click()
    const session = scanArchive((await receive(ctx, 'project', name)).b)
    await close()
    const p = session.project,
      c = p.tracks[0].clips[0]
    assert.equal(p.tracks.length, 1)
    assert.equal(c.at, 0)
    assert.equal(c.from, 0)
    assert.equal(c.until, 286650)
    assert.equal(p.markers.length, 1)
    assert(p.loop)
    log.state = {
      samples: [c.from, c.until],
      position: c.at,
      loop: p.region,
      marker: p.markers[0].at,
    }
    await snap(name + '-02-keyboard')
    await goto('quick')
    await page.locator('.stats-strip').waitFor()
    await settle()
    log.loss = await page.evaluate(() => {
      const all = window.contexts.filter((c) => !c.isContextLost())
      for (const gl of all) gl.getExtension('WEBGL_lose_context')?.loseContext()
      return all.length
    })
    await settle()
    await goto('models')
    await page.locator('.catalog .model-main').first().waitFor()
    await goto('studio')
    await clip.waitFor()
    await overflow('loss')
    await snap(name + '-03-lost')
    console.log('keyboard, zoom and post-loss navigation OK', log.loss, log.state)
  },
  { port: mobile ? 4836 : 4835, mobile, motion: 'no-preference', camera: false },
)
writeFileSync(folder + '/' + name + '.json', JSON.stringify(result, null, 2) + '\n')
