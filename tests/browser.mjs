import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
async function exercise(extended = false) {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s)),
    sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const res = {
    width: innerWidth,
    height: innerHeight,
    voices: all('.voice').length,
    glass: all('[data-glass-ready]').length,
    outputs: [],
  }
  const until = async (fn, why, limit = 42000) => {
    const end = performance.now() + limit
    while (!fn()) {
      if (performance.now() > end)
        throw Error(why + ' ' + document.body.innerText.slice(-250))
      await sleep(100)
    }
  }
  async function tap(s, i = 0) {
    await until(() => all(s)[i] && !all(s)[i].disabled, s)
    const e = all(s)[i]
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    e.click()
    await sleep(120)
  }
  function intercept(e) {
    const a = e.target.closest('a[download]')
    if (!a) return
    e.preventDefault()
    fetch(a.href)
      .then((r) => r.blob())
      .then(async (b) => {
        const h = [...new Uint8Array(await b.slice(0, 12).arrayBuffer())]
        res.outputs.push({
          name: a.download,
          type: b.type,
          size: b.size,
          header: h.slice(0, 4),
        })
      })
  }
  document.addEventListener('click', intercept, true)
  try {
    if (res.voices !== 61 || document.documentElement.scrollWidth > innerWidth)
      throw Error('viewport or voice count')
    if (!location.search.includes('demo')) {
      await tap('.status')
      await tap('.choice', 1)
    }
    await tap('.samples button', 1)
    await until(() => $('.doctor') && !$('.task'), 'sample')
    res.input = $('.drop').innerText
    await tap('.portrait', 1)
    await tap('.hear', 1)
    await until(() => $('.notice') && !$('.task'), 'preview')
    res.preview = $('.notice').innerText
    await tap('.notice')
    await tap('.runRow .toggle')
    await tap('.convert')
    await until(() => $('.full') && !$('.task'), 'ten second render')
    res.duration = $('.transport small').innerText
    if (!res.duration.includes('00:10')) throw Error('preview length')
    await tap('.listen')
    await tap('.tracks button')
    await tap('.tracks button', all('.tracks button').length - 1)
    res.switched = all('.tracks button').at(-1).getAttribute('aria-pressed')
    if (extended) {
      await tap('.libHead button')
      await tap('.portrait', 0)
      await tap('.portrait', 2)
      await tap('.convert')
      await until(
        () =>
          all('.tracks button').some((x) => x.innerText === 'C') && !$('.task'),
        'compare',
      )
      res.comparison = $('.tracks').innerText
      await tap('.tracks button', all('.tracks button').length - 1)
    }
    for (const i of [0, 2, 3]) {
      const n = res.outputs.length
      await tap('.export')
      await until(() => $('dialog .choice'), 'export')
      if (all('dialog .choice')[i].disabled)
        throw Error('unsupported format ' + i)
      await tap('dialog .choice', i)
      await until(() => res.outputs.length > n && !$('dialog'), 'download ' + i)
    }
    res.overflow = document.documentElement.scrollWidth - innerWidth
    return res
  } finally {
    document.removeEventListener('click', intercept, true)
  }
}
const web = await preview({
  preview: { host: '127.0.0.1', port: 4386, strictPort: true },
})
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
    ],
  })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (
        /^https?:/.test(r.url()) &&
        !r.url().startsWith('http://127.0.0.1:4386/')
      )
        errors.push('unexpected network origin')
    })
    await page.goto('http://127.0.0.1:4386/?classic&rvc')
    await page.waitForSelector('.voice')
    await page.waitForSelector('[data-glass-ready]', { state: 'attached' })
    const result = await page.evaluate(exercise, width > 600)
    assert.ok(result.overflow <= 0)
    assert.equal(result.switched, 'true')
    assert.ok(result.glass > 0)
    assert.equal(result.outputs.length, 3)
    assert.deepEqual(result.outputs[0].header, [82, 73, 70, 70])
    assert.deepEqual(result.outputs[2].header, [26, 69, 223, 163])
    assert.ok(result.outputs.every((x) => x.size > 1000))
    assert.deepEqual(errors, [])
    console.log(result)
    await page.close()
  }
} finally {
  await browser?.close()
  await web.close()
}
