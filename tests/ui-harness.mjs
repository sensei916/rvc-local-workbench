import { preview } from 'vite'
import { chromium, firefox, webkit } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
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
    relayFixtures = [],
    webgl = true,
    softwareDeviceTest = false,
    loopbackCert,
    collect = process.env.TRACE === '1',
    engine = 'chromium',
  } = {},
) {
  for (const endpoint of relayFixtures) {
    const u = new URL(endpoint)
    assert.equal(u.hostname, '127.0.0.1')
    assert.equal(u.protocol, 'https:')
    assert.equal(u.pathname, '/fixture/')
    assert(u.port)
  }
  function localTestRequest(req) {
    return (
      relayFixtures.some((u) => req.url().startsWith(u)) &&
      ['GET', 'HEAD', 'OPTIONS'].includes(req.method())
    )
  }
  if (loopbackCert) {
    assert(externalUrl?.startsWith('https://127.0.0.1:') || relayFixtures.length > 0)
    assert.match(loopbackCert, /^[A-Za-z0-9+/]{43}=$/)
  }
  const base = '/studio-3/'
  mkdirSync(folder, { recursive: true })
  const server = externalUrl
    ? null
    : await preview({ base, preview: { host: '127.0.0.1', port, strictPort: true } })
  let closed = false
  async function disableHost() {
    if (!server || closed) return
    server.httpServer.closeAllConnections()
    await server.close()
    closed = true
  }
  const url = externalUrl ?? 'http://127.0.0.1:' + port + base
  const browser =
    engine === 'firefox'
      ? await firefox.launch()
      : engine === 'webkit'
        ? await webkit.launch({ executablePath: webkit.executablePath(), headless: true })
        : await chromium.launch({
            executablePath: process.env.CHROME_PATH || undefined,
            args: [
              '--autoplay-policy=no-user-gesture-required',
              '--disable-dev-shm-usage',
              '--enable-unsafe-swiftshader',
              // Isolated integration test only. No flags reach the shipped app.
              ...(softwareDeviceTest
                ? ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-vulkan=swiftshader']
                : []),
              ...(camera ? fake : []),
              ...(!webgl ? ['--disable-webgl'] : []),
              ...(loopbackCert ? ['--ignore-certificate-errors-spki-list=' + loopbackCert] : []),
            ],
          })
  const view = { width, height }
  const context = await browser.newContext({
    viewport: view,
    isMobile: engine === 'firefox' ? undefined : mobile,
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
    engine,
    browser: browser.version(),
    requests: {},
    errors: [],
    outbound: [],
  }
  const actions = []
  if (collect) {
    await page.exposeFunction('velaTestAction', (x) => {
      if (actions.length < 5500) actions.push(x)
    })
    await page.addInitScript(() => {
      // Capture control labels and actual input events in a fresh fixture
      // profile only. Never record file contents, typed values, or audio.
      function record(e) {
        // The delegated Escape handler on the classic confirmation region
        // owns this key. It intentionally stops it before dialog dismissal.
        const scope =
          e.type === 'keydown' && e.key === 'Escape' && e.target instanceof Element
            ? e.target.closest('section.confirmBox[data-command]')
            : null
        const el =
          scope ??
          (e.target instanceof Element
            ? e.target.closest(
                'button,[role=button],[role=slider],summary,select,input,textarea,a,canvas,.clip,[data-testid],[data-command]',
              )
            : null)
        if (!el || el.matches(':disabled')) return
        if (e.type === 'input' && !el.matches('input[type=number],input[type=range]')) return
        if (
          e.type === 'keydown' &&
          ![
            'Enter',
            'Escape',
            'Home',
            'End',
            'Escape',
            'ArrowRight',
            'ArrowLeft',
            ' ',
            'Delete',
            'Backspace',
          ].includes(e.key)
        )
          return
        if (el.tagName === 'DIALOG' && e.target !== el) return
        if (
          e.type === 'pointerdown' &&
          !el.matches(
            'canvas,.clip,[role=slider],[data-command]:not(button,textarea,input,select,a,summary)',
          )
        )
          return
        const dialog = el.closest('dialog')
        const compact = (s) =>
          String(s || '')
            .trim()
            .replace(/\s+/g, ' ')
            .slice(0, 74)
        const item = {
          route: document.querySelector('[data-page]')?.dataset.page || 'legacy',
          dialog: compact(dialog?.querySelector('h2')?.innerText),
          type: e.type,
          key: e.type === 'keydown' ? e.key : undefined,
          trusted: e.isTrusted,
          tag: el.tagName,
          cmd:
            el.dataset.command ??
            (el.getAttribute('role') === 'slider'
              ? el.closest('[data-command]')?.dataset.command
              : undefined),
          kind: el.getAttribute('type') || undefined,
          cls: compact(el.className),
          label: compact(
            el.getAttribute('aria-label') ||
              el.title ||
              (el.matches('button,summary,a') ? el.innerText : el.closest('label')?.innerText),
          ),
          data: Object.fromEntries(
            Object.entries(el.dataset).filter(([k]) =>
              /^(testid|install|tone|pageLink|drawer|filter|export|input|mode|tab|action|format|panel)$/.test(
                k,
              ),
            ),
          ),
        }
        void window.velaTestAction(item).catch(() => {})
      }
      for (const name of ['click', 'change', 'input', 'keydown', 'pointerdown', 'dblclick', 'drop'])
        window.addEventListener(name, record, true)
    })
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
    if (/^(blob:|data:)/.test(target) || localTestRequest(req)) return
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
    if (localTestRequest(req)) return r.continue()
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
    await fn({ browser, context, page, url, log, goto, idle, by, snap, overflow, disableHost })
    assert.deepEqual(log.errors, [])
    assert.deepEqual(log.outbound, [])
    log.asserted = true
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
    if (collect) {
      const script = process.argv[1].split('/').at(-1).replace('.mjs', '')
      mkdirSync(resolve(folder, 'actions'), { recursive: true })
      writeFileSync(
        resolve(folder, 'actions', script + '-' + engine + '-' + port + '-' + width + '.json'),
        JSON.stringify(
          { script, engine, port, width, passed: log.asserted === true, actions },
          null,
          1,
        ) + '\n',
      )
    }
    await context.close()
    if (video) file = await page.video().path()
    await browser.close()
    if (!closed) await server?.close()
  }
  return { ...log, ...(file ? { file } : {}) }
}
