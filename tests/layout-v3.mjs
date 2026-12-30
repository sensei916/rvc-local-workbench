import { runUi, folder } from './ui-harness.mjs'
import { signal } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const prefix = process.env.LAYOUT || 'layout'
const desktop = process.env.ONLY === 'desktop'
const final = process.env.CHECK === '1'
const report = await runUi(
  async ({ page, log, goto, by, snap, idle }) => {
    const failures = [],
      rows = (log.rows = [])
    const width = async (width, height) => {
      await page.setViewportSize({ width, height })
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      )
    }
    async function check(name, shot = false) {
      const stats = await page.evaluate(() => {
        const clean = (el) =>
          el.className?.toString().split(' ').slice(0, 2).join('.') || el.nodeName
        const visible = (e) => !!e.offsetWidth && getComputedStyle(e).visibility !== 'hidden'
        const box = (e) => e.getBoundingClientRect()
        const root = document.documentElement
        const page = innerWidth
        const failures = [],
          clip = [],
          small = []
        const inside = document.querySelector('dialog[open]') || document.body
        if (root.scrollWidth > root.clientWidth + 1) failures.push('page ' + root.scrollWidth)
        for (const e of inside.querySelectorAll('button,label,[role=tab],input,select,summary,a')) {
          if (!visible(e)) continue
          const b = box(e)
          const id = (
            e.dataset.testid ||
            e.dataset.pageLink ||
            e.getAttribute('aria-label') ||
            e.textContent ||
            clean(e)
          )
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 28)
          if (['hidden', 'file'].includes(e.type)) continue
          const scrollable = (el) =>
            ['auto', 'scroll'].includes(getComputedStyle(el).overflowX) &&
            el.scrollWidth > el.clientWidth
          let p = e.parentElement
          let scroll = false
          while (p && p !== inside) {
            if (scrollable(p)) {
              scroll = true
              break
            }
            p = p.parentElement
          }
          if (!scroll && (b.left < -1 || b.right > page + 1))
            failures.push([id, Math.floor(b.left), Math.ceil(b.right)])
          if (e.tagName === 'BUTTON' && !e.disabled && (b.height < 24 || b.width < 24))
            small.push(id)
          if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 2 && !scrollable(e))
            clip.push([id, clean(e), e.clientWidth, e.scrollWidth])
        }
        const nav = box(document.querySelector('.top nav'))
        const foot = box(document.querySelector('footer'))
        if (innerWidth <= 860 && foot.bottom > nav.top + 1) failures.push('bottom overlap')
        const dialog = document.querySelector('dialog[open]')
        if (dialog && (box(dialog).bottom > innerHeight + 1 || box(dialog).top < -1))
          failures.push('dialog bounds')
        const issueRows = [
          ...inside.querySelectorAll(
            'header,nav,footer,main,.panel,.row,.segment,.tool-row,.detail-stack',
          ),
        ]
          .filter(
            (x) =>
              visible(x) &&
              x.scrollWidth > x.clientWidth + 2 &&
              !['auto', 'scroll'].includes(getComputedStyle(x).overflowX),
          )
          .map((e) => [clean(e), e.clientWidth, e.scrollWidth])
        return {
          page: document.querySelector('.resonance').dataset.page,
          width: page,
          height: innerHeight,
          lang: root.lang,
          theme: root.className,
          failures,
          clip,
          small,
          issueRows,
        }
      })
      rows.push({ name, ...stats })
      if (stats.failures.length) {
        console.log(name, stats.width, JSON.stringify(stats.failures).slice(0, 230))
        failures.push(stats)
      }
      if (shot) await snap(prefix + '-' + stats.width + '-' + name)
    }
    const sizeList = desktop
      ? [
          [1440, 900],
          [1920, 1080],
          [1024, 768],
          [870, 580],
        ]
      : [
          [390, 844],
          [320, 568],
          [667, 375],
          [844, 390],
          [768, 1024],
        ]
    for (const [w, h] of sizeList) {
      await width(w, h)
      await check('start', true)
    }
    await width(...sizeList[0])
    await by('audio-files').setInputFiles(
      signal(48000, 2.5, 227, '小节三 Metrical vocal fragment long name A12134567891014.wav'),
    )
    await page.locator('.stats-strip').waitFor()
    await idle()
    for (const en of [false, true]) {
      if (en) {
        await by('theme').click()
        await by('settings').click()
        await by('lang').click()
        await page.locator('html[lang=en]').waitFor()
        await page.keyboard.press('Escape')
      }
      for (const route of ['quick', 'studio', 'duet', 'speech', 'models', 'projects']) {
        await goto(route)
        for (const [w, h] of sizeList) {
          await width(w, h)
          await check(
            (en ? 'en-' : 'zh-') + route,
            w === 320 || w === 667 || w === 1440 || w === 390,
          )
        }
        await width(...sizeList[0])
      }
      await goto('quick')
      await by('customize').click()
      await page.locator('dialog[open]').waitFor()
      for (const [w, h] of sizeList) {
        await width(w, h)
        await check((en ? 'en-' : 'zh-') + 'dialog', w === 320 || w === 667)
      }
      await page.keyboard.press('Escape')
      await width(...sizeList[0])
    }
    if (final) {
      const tab = page.locator('[data-page-link=quick]')
      await tab.focus()
      await page.keyboard.press('ArrowRight')
      await page.locator('.surface.studio').waitFor({ timeout: 5000 })
      await page.keyboard.press('End')
      await page.locator('.surface.projects').waitFor({ timeout: 5000 })
      await page.keyboard.press('Home')
      await page.locator('.surface.quick').waitFor({ timeout: 5000 })
      await by('settings').focus()
      await page.keyboard.press('Enter')
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      assert(await by('settings').evaluate((e) => document.activeElement === e))
      log.focus = true
    }
    console.log(rows.length, 'rows', failures.length, 'issues')
    log.failed = failures.length
  },
  { mobile: !desktop, port: desktop ? 4812 : 4813, motion: 'reduce' },
)
writeFileSync(
  folder + '/' + prefix + (desktop ? '-desktop' : '-touch') + '.json',
  JSON.stringify(report, null, 2) + '\n',
)
assert.equal(report.failed, 0)
if (final)
  for (const row of report.rows) {
    assert.deepEqual(row.clip, [], row.name + ' ' + row.width + ' clipped text')
    assert.deepEqual(row.issueRows, [], row.name + ' ' + row.width + ' internal overflow')
    assert.deepEqual(row.small, [], row.name + ' ' + row.width + ' under 24px')
  }
