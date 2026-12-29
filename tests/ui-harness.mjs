import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
export const folder = resolve(process.env.EVIDENCE || 'test-results')
export const probes = process.env.PROBES
export const fake = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
export async function runUi(
  fn,
  {
    port = 4766,
    mobile = false,
    width = mobile ? 390 : 1440,
    height = mobile ? 844 : 900,
    video = false,
    motion = 'reduce',
    camera = true,
    externalUrl,
  } = {},
) {
  const base = '/studio-next/'
  mkdirSync(folder, { recursive: true })
  const server = externalUrl
    ? null
    : await preview({ base, preview: { host: '127.0.0.1', port, strictPort: true } })
  const url = externalUrl ?? 'http://127.0.0.1:' + port + base
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--disable-dev-shm-usage',
      '--enable-unsafe-swiftshader',
      ...(camera ? fake : []),
    ],
  })
  const view = { width, height }
  const context = await browser.newContext({
    viewport: view,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    reducedMotion: motion,
    acceptDownloads: true,
    ...(video ? { recordVideo: { dir: folder, size: view } } : {}),
  })
  const page = await context.newPage()
  const log = {
    viewport: view,
    touch: mobile,
    browser: browser.version(),
    requests: {},
    errors: [],
    outbound: [],
  }
  page.on('pageerror', (e) => {
    log.errors.push(e.message)
    console.error('JS', e.stack?.slice(0, 510))
  })
  page.on('console', (e) => {
    if (e.type() === 'error' || (e.type() === 'warning' && process.env.VERBOSE))
      console.error(e.type(), e.text().slice(0, 330))
  })
  context.on('request', (req) => {
    const target = req.url()
    if (/^(blob:|data:)/.test(target)) return
    if (
      !target.startsWith(url) ||
      !(
        req.method() === 'GET' ||
        (req.method() === 'HEAD' && target.startsWith(url + 'private-fixture/'))
      )
    )
      log.outbound.push(req.method() + ' ' + target.slice(0, 200))
    const key = target.slice(url.length).split('?')[0].split('/')[0] || 'entry'
    log.requests[key] = (log.requests[key] || 0) + 1
  })
  await context.route('**/*', (r) => {
    const req = r.request()
    if ((req.url().startsWith(url) || /^(blob:|data:)/.test(req.url())) && req.method() === 'GET')
      return r.continue()
    return r.abort()
  })
  const by = (id) => page.getByTestId(id)
  const goto = async (s) => {
    await page.locator('[data-page-link=' + s + ']').click()
    await page.locator('.surface.' + s).waitFor()
  }
  const idle = () => page.locator('.resonance[data-inferring=false]').waitFor({ timeout: 90000 })
  const snap = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: resolve(folder, name + '.png'), animations: 'disabled' })
  }
  const overflow = async (name) => {
    const sizes = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
      broken: [
        ...document.querySelectorAll(
          'body,main,header,nav,footer,.panel,.row,.segment,.tool-row,.detail-stack',
        ),
      ]
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)
        .map((e) => [e.tagName + '.' + e.className, e.clientWidth, e.scrollWidth]),
    }))
    ;(log.layouts ??= {})[name] = sizes
    assert.ok(sizes.width >= sizes.scroll, JSON.stringify(sizes))
  }
  page.setDefaultTimeout(45000)
  let file
  try {
    const then = Date.now()
    await page.goto(url)
    await idle()
    await page.evaluate(() => document.fonts.ready)
    log.firstReadyMs = Date.now() - then
    await fn({ browser, context, page, url, log, goto, idle, by, snap, overflow })
    assert.deepEqual(log.errors, [])
    assert.deepEqual(log.outbound, [])
  } catch (err) {
    console.error(
      'UI failure',
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      )?.slice(-1100),
    )
    await snap('failure-' + port).catch(() => {})
    throw err
  } finally {
    await context.close()
    if (video) file = await page.video().path()
    await browser.close()
    await server?.close()
  }
  return { ...log, ...(file ? { file } : {}) }
}
