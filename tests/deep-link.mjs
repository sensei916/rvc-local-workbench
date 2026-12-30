import { runUi, folder } from './ui-harness.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const result = await runUi(
  async ({ page, context, log, url }) => {
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const out = (log.cases = [])
    await context.setOffline(true)
    for (const [path, mode] of [
      ['', 'quick'],
      ['?view=studio', 'studio'],
      ['?view=studio#test', 'studio'],
      ['#models', 'models'],
      ['index.html?view=duet#take', 'duet'],
      ['?view=speech', 'speech'],
      ['?view=projects', 'projects'],
      ['?view=constructor#unsupported', 'quick'],
      ['?view=invalid#speech', 'speech'],
    ]) {
      const next = await context.newPage()
      const row = { path, expected: mode }
      out.push(row)
      try {
        const res = await next.goto(url + path, { timeout: 12000 })
        row.sw = res.fromServiceWorker()
        await next.locator('.resonance[data-inferring="false"]').waitFor({ timeout: 15000 })
        row.actual = await next.locator('.resonance').getAttribute('data-page')
        await next.reload()
        await next.locator('.resonance[data-inferring="false"]').waitFor({ timeout: 15000 })
        row.refreshed = await next.locator('.resonance').getAttribute('data-page')
      } catch (e) {
        row.error = e.message.split('\n')[0]
      }
      await next.close()
      console.log(row)
    }
    assert(out.every((x) => x.sw && x.expected === x.actual && x.expected === x.refreshed))
  },
  { port: 4811 },
)
writeFileSync(folder + '/deep-link.json', JSON.stringify(result, null, 2) + '\n')
