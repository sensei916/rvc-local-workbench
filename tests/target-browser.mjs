// Measurements come from the browser's actual painted hit-test tree. No
// synthetic clicks, forced clicks or DOM/canvas changes are used here.
import { runUi, folder } from './ui-harness.mjs'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
const pre = process.env.BEFORE === '1'
const report = []
for (const mobile of [false, true]) {
  const log = await runUi(
    async ({ by, page, goto, log, snap }) => {
      page.setDefaultTimeout(13000)
      const widths = mobile
        ? [
            [320, 568],
            [390, 844],
            [844, 390],
          ]
        : [
            [1440, 900],
            [1024, 768],
            [1920, 1080],
          ]
      const steps = (log.targets = [])
      const dlg = page.locator('dialog[open]')
      const close = async () => {
        await page.keyboard.press('Escape')
        await dlg.waitFor({ state: 'detached' })
      }
      const inspect = async (root, key, id) => {
        const row = root
          .locator('.shelf-row,.model-row')
          .filter({ has: page.locator('[data-install=aurora-' + id + ']') })
        await row.waitFor()
        await row.evaluate((x) => x.scrollIntoView({ block: 'center' }))
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        )
        const m = await row.evaluate((r) => {
          const buttons = Array.from(r.querySelectorAll(':scope > button'))
          const targets = buttons.map((b) => {
            const a = b.getBoundingClientRect()
            const name = b.dataset.install
              ? 'install'
              : b.classList.contains('favorite')
                ? 'favorite'
                : 'main'
            const top = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
            return {
              name,
              cmd: b.dataset.command,
              left: a.x,
              right: a.right,
              width: a.width,
              height: a.height,
              hit: b === top?.closest('button'),
              top: top?.closest('button')?.dataset.command,
              label: b.innerText.slice(0, 28),
            }
          })
          const crossed = targets.some((a, i) => i > 0 && a.left < targets[i - 1].right - 0.5)
          return {
            targets,
            crossed,
            pageOverflow:
              document.documentElement.scrollWidth - document.documentElement.clientWidth,
            lang: document.documentElement.lang,
            viewport: [innerWidth, innerHeight],
          }
        })
        steps.push({ ...m, key, id })
      }
      const rows = async (host, key) => {
        for (const id of ['lumen', 'amber']) await inspect(host, key, id)
      }
      for (const en of [false, true]) {
        if (en) {
          await by('settings').click()
          await by('lang').click()
          if (await dlg.count()) await close()
        }
        for (const [width, height] of widths) {
          await page.setViewportSize({ width, height })
          await goto('quick')
          await by('pick').click()
          await rows(dlg, 'quick')
          if ((width === 320 || width === 1440) && !en)
            await snap((pre ? 'before-' : '') + 'action-targets-' + width)
          if (!pre && !en && (width === 320 || width === 1440)) {
            const tap = (node) => (mobile ? node.tap() : node.click())
            const pick = dlg.locator('[data-install=aurora-lumen]')
            const heart = dlg
              .locator('.shelf-row')
              .filter({ has: page.locator('[data-install=aurora-lumen]') })
              .locator('.favorite')
            await tap(heart)
            assert.equal(await heart.getAttribute('aria-pressed'), 'true')
            await tap(pick)
            await by('approve-download').waitFor()
            await tap(
              page.getByRole('dialog').last().getByRole('button', { name: '取消', exact: true }),
            )
            await by('approve-download').waitFor({ state: 'hidden' })
            await page.locator('.resonance[data-inferring=false]').waitFor()
            assert.equal(await heart.getAttribute('aria-pressed'), 'true')
            await tap(heart)
            assert.equal(await heart.getAttribute('aria-pressed'), 'false')
            assert.equal(log.requests.palettes ?? 0, 0)
            log.cancelledBeforeBytes = true
          }
          await close()
          await goto('models')
          await rows(page.locator('.catalog'), 'catalog')
          await goto('studio')
          const bar = page.locator('.desktop-shelf')
          if (await bar.isVisible()) await rows(bar, 'studio')
          else {
            await page.locator('.timeline-foot button.mobile-only').first().click()
            await rows(dlg, 'studio-drawer')
            await close()
          }
        }
      }
    },
    { mobile, port: mobile ? 4876 : 4875, collect: !pre },
  )
  report.push(log)
}
const samples = report.flatMap((r) => r.targets)
const blocked = samples.filter(
  (r) => r.crossed || r.pageOverflow > 1 || r.targets.length !== 3 || r.targets.some((b) => !b.hit),
)
writeFileSync(
  join(folder, (pre ? 'before-' : '') + 'action-targets.json'),
  JSON.stringify({ rows: samples.length, blocked: blocked.length, report }, null, 2) + '\n',
)
console.log('Actual shelf/catalog hit test', samples.length, 'rows', blocked.length, 'blocked')
for (const r of blocked.slice(0, 2)) console.log(JSON.stringify(r))
assert.equal(samples.length, 72)
assert.equal(blocked.length, 0)
