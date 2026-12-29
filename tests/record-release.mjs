// Actual Playwright screen recording, no injected styles, demo data or animation.
import { runUi, folder } from './ui-harness.mjs'
import { writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const mobile = process.argv[2] === 'mobile'
const device = mobile ? 'mobile' : 'desktop'
const result = await runUi(
  async (ctx) => {
    const { page, by, snap, log, idle, overflow } = ctx
    const start = Date.now()
    const step = async (name, ms = 850) => {
      const t = Date.now() - start
      log.chapters.push({ name, t })
      await page.waitForTimeout(ms)
    }
    const tap = async (loc) => {
      if (mobile) return loc.tap({ timeout: 50000 })
      await loc.hover({ timeout: 50000 })
      await page.waitForTimeout(185)
      return loc.click()
    }
    const choose = async (section) => {
      await tap(page.locator('[data-page-link=' + section + ']'))
      await page.locator('.surface.' + section).waitFor()
    }
    const shot = async (name) => {
      await page.mouse.move(2, 2)
      await page.waitForTimeout(450)
      await overflow(name)
      await snap(device + '-' + name)
    }
    log.chapters = []
    log.material =
      'App built-in synthetic vowel practice, original-audio arrangement. No trained voice or recording.'
    await page.locator('h1').first().waitFor()
    await step('快速翻唱', 800)
    await shot('01-light')
    await tap(by('signal'))
    await page.locator('.stats-strip').waitFor({ timeout: 50000 })
    await idle()
    await step('本地合成练习', 1350)
    await choose('duet')
    await page.locator('.clip').first().waitFor()
    await step('合唱时间线', 950)
    const first = page.locator('.clip').first()
    const rect = await first.boundingBox()
    const x = rect.x + rect.width * 0.43,
      y = rect.y + Math.min(31, rect.height * 0.51)
    if (mobile) await page.touchscreen.tap(x, y)
    else {
      await page.mouse.move(x, y, { steps: 9 })
      await page.mouse.click(x, y)
    }
    await step('定位播放头', 480)
    await tap(by('split'))
    await page.locator('.clip').nth(1).waitFor()
    assert.equal(await page.locator('.fade').count(), 2)
    await step('分割与交叉淡化', 950)
    await tap(page.getByTitle('撤销', { exact: true }))
    await step('撤销', 525)
    await tap(page.getByTitle('重做', { exact: true }))
    await step('重做', 580)
    const drawer = page.locator('.timeline-foot button').last()
    if (mobile) {
      await tap(drawer)
      await step('片段参数', 780)
    }
    const inspector = page.locator(mobile ? 'dialog .inspector' : '.desktop-inspector .inspector')
    const doubling = inspector.getByRole('button', { name: '复唱 28 ms' })
    await tap(doubling)
    await page.locator('.lane-head').nth(1).waitFor()
    await step('两轨复唱', 780)
    if (mobile) {
      await tap(page.locator('dialog .dialog-head button').last())
      await step('返回时间线', 800)
    }
    await tap(by('theme'))
    await page.locator('html.dark').waitFor()
    await step('深色模式', 820)
    if (mobile) {
      await tap(drawer)
      await step('打开检查器', 650)
    }
    await tap(inspector.getByTestId('inspector-track'))
    await step('轨道参数', 750)
    const high = inspector.getByRole('switch', { name: '高通滤波' })
    await tap(high)
    await step('启用轨道高通', 920)
    if (mobile) {
      await tap(page.locator('dialog .dialog-head button').last())
      await step('合唱布局', 600)
    }
    if (!mobile) {
      await tap(first)
      await tap(inspector.getByTestId('inspector-clip'))
      await tap(doubling)
      await page.locator('.lane-head').nth(2).waitFor()
      await tap(inspector.getByTestId('inspector-master'))
      await step('三轨与母带', 880)
    }
    await shot('02-dark')
    log.lanes = await page.locator('.lane-head').count()
    log.clips = await page.locator('.clip').count()
    await step('已保存', 1350)
    log.elapsedMs = Date.now() - start
  },
  {
    mobile,
    port: mobile ? 4797 : 4796,
    motion: 'no-preference',
    video: true,
    externalUrl: process.env.VELA_LOCAL_URL,
  },
)
renameSync(result.file, resolve(folder, device + '-capture.webm'))
delete result.file
writeFileSync(resolve(folder, device + '-capture.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
