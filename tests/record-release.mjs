// Continuous capture of the production page. The browser input is synthetic.
// Delayed local palette responses preserve all bytes and allow the progress
// and resume states to be read. No overlay or UI data injected into the app.
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive, wav, sha } from './ui-diagnostics.mjs'
import { writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const mobile = process.argv[2] === 'mobile' || process.env.ONLY === 'mobile'
const device = mobile ? 'mobile' : 'desktop'
const shotId = 'tour-' + device
function material() {
  const r = 48000,
    sec = 5.4
  const input = signal(r, sec, 0, '风中的元音 · 合成练习.wav')
  let state = 1248780,
    phase = 0
  const tau = 2 * Math.PI
  for (let i = 0; i < Math.round(r * sec); i++) {
    const t = i / r,
      env = Math.sin(Math.PI * Math.min(1, Math.max(0, Math.min(t, sec - t) * 4)) * 0.5) ** 2
    const p = t + 0.06 * Math.sin(t * 0.77)
    const pulses = (0.31 + 0.69 * Math.cos(p * 3.36) ** 2) * (0.82 + 0.18 * Math.cos(t * 7.72))
    phase += (tau * (185 + 2.85 * Math.sin(t * 32.7) + 0.7 * Math.cos(0.97 * t))) / r
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    const y =
      0.62 * Math.sin(phase) +
      0.28 * Math.cos(2 * phase) +
      0.19 * Math.sin(3 * phase) +
      0.1 * Math.sin(6 * phase) +
      0.036 * Math.sin(11 * phase) +
      0.004 * (state / 2147483648 - 1)
    input.buffer.writeInt16LE(Math.round(15100 * y * pulses * env), 44 + i * 2)
  }
  return input
}
const result = await runUi(
  async (ctx) => {
    const { page, context, by, idle, snap, log, overflow } = ctx
    const start = Date.now(),
      src = material(),
      chapters = (log.chapters = [])
    page.setDefaultTimeout(65000)
    const step = async (name, ms = 780) => {
      const t = Date.now() - start
      chapters.push({ name, t })
      console.log(t, name)
      if (ms) await page.waitForTimeout(ms)
    }
    const touch = async (el) => {
      if (mobile) return el.tap()
      await el.hover()
      await page.waitForTimeout(160)
      await el.click()
    }
    const photos = async (name, ms = 260) => {
      if (ms) await page.waitForTimeout(ms)
      await overflow(name)
      await snap(shotId + '-' + name)
    }
    const close = async () => {
      await touch(page.locator('dialog .dialog-head button').last())
      await page.locator('dialog').waitFor({ state: 'detached' })
    }
    const nav = async (key) => {
      await touch(page.locator('[data-page-link=' + key + ']'))
      await page.locator('.surface.' + key).waitFor()
    }
    const selectInput = async (trigger) => {
      const chooser = page.waitForEvent('filechooser')
      await touch(trigger)
      await (await chooser).setFiles(src)
    }
    const choice = (key) => page.locator('[data-tone=aurora-' + key + ']')
    const ready = async (key) => {
      await page.locator('[data-tone=aurora-' + key + '][aria-pressed=true]').waitFor()
      await idle()
    }
    const served = (log.requestsAFM = [])
    const latency = (log.simulatedResponseDelayMs = 720)
    await context.route('**/palettes/**', async (route) => {
      await new Promise((r) => setTimeout(r, latency))
      await route.fallback().catch(() => {})
    })
    page.on('response', (r) => {
      if (r.url().includes('/palettes/'))
        served.push([r.url().split('/').at(-1), r.status(), Date.now() - start])
    })
    log.release = await page.evaluate(
      async () => (await (await fetch('offline-assets.json')).json()).release,
    )
    log.source = {
      name: src.name,
      sha256: sha(src.buffer),
      frames: 259200,
      rate: 48000,
      synthetic: true,
    }
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await step('快速翻唱', 1050)
    await photos('01-home')
    // Real permission refusal within a disposable context. No microphone signal.
    await context.grantPermissions([], { origin: new URL(page.url()).origin })
    await touch(by('record'))
    await by('repair-import').waitFor()
    await step('麦克风未授权，改用文件', 870)
    await photos('02-recovery')
    await selectInput(by('repair-import'))
    await page.locator('.stats-strip').waitFor()
    await idle()
    await step('本机导入与诊断', 980)
    await photos('03-input')
    if ((await page.locator('[data-input=song]').getAttribute('aria-pressed')) === 'true')
      await touch(page.locator('[data-input=voice]'))
    await touch(choice('lumen'))
    await by('approve-download').waitFor()
    await step('确认流光的来源和体积', 1250)
    assert.equal(served.length, 0)
    await photos('04-consent')
    await touch(by('approve-download'))
    await page.waitForFunction(() => {
      const p = document.querySelector('.transfer progress')
      return p && p.value > 12 && p.value < 100
    })
    await step('实际下载与分块校验', 140)
    await photos('05-progress', 0)
    await ready('lumen')
    assert.equal(served.filter(([k]) => k.startsWith('lumen')).length, 11)
    await step('安装与试算通过', 880)
    await photos('06-ready')
    await touch(by('quick-render'))
    await step('生成本机人声', 100)
    await by('delivery').waitFor({ timeout: 125000 })
    await idle()
    await step('试听与计量', 550)
    await touch(by('play'))
    await page
      .locator('[data-testid=play][title="暂停"],[data-testid=play][aria-label="暂停"]')
      .waitFor()
    await step('播放母带', 1200)
    await photos('07-playing')
    await touch(by('play'))
    await touch(by('delivery'))
    await page.locator('.exports').waitFor()
    await page.locator('[data-export=flac]:enabled').waitFor()
    await step('交付中心', 1050)
    await photos('08-delivery')
    const file = await receive(ctx, 'wav', shotId)
    log.quick = {
      sha256: file.hash,
      ...wav(file.b, { frames: 259200, rate: 48000, bits: 32, channels: 2 }),
    }
    await step('导出浮点 WAV', 800)
    await close()
    await touch(choice('amber'))
    await step('第二款音色', 570)
    await touch(by('approve-download'))
    await page.waitForFunction(() => {
      const p = document.querySelector('.transfer progress')
      return p && p.value > 18 && p.value < 92
    })
    await touch(by('cancel'))
    await idle()
    await choice('amber').filter({ hasText: '继续安装' }).waitFor()
    await step('暂停后保留已验证的分块', 920)
    await photos('09-restart')
    const before = served.filter(([k]) => k.startsWith('amber')).length
    await page.reload()
    await idle()
    await choice('amber').filter({ hasText: '继续安装' }).waitFor()
    await step('重开原工程', 660)
    await touch(choice('amber'))
    await step('续装琥珀', 200)
    await ready('amber')
    const all = served.filter(([k]) => k.startsWith('amber')).length
    log.resumedPieces = before - (all - 11)
    assert(log.resumedPieces > 0)
    await step('续装成功', 850)
    const cached = served.length
    await touch(choice('lumen'))
    await ready('lumen')
    await step('复用已安装音色', 620)
    await nav('studio')
    const clips = page.locator('.clip')
    await clips.first().waitFor()
    await step('专业 Studio', 900)
    await photos('10-studio')
    await touch(by('theme'))
    await page.locator('html.dark').waitFor()
    await step('深色时间轴', 850)
    const drawer = page.locator('.timeline-foot').getByRole('button', { name: '调音' })
    const pane = page.locator(mobile ? 'dialog .inspector' : '.desktop-inspector .inspector')
    const act = (id) => touch(pane.getByTestId(id))
    const field = async (el, value) => {
      await el.scrollIntoViewIfNeeded()
      await el.fill(String(value))
      await page.waitForTimeout(280)
      await el.blur()
    }
    if (mobile) await touch(drawer)
    await act('open-pitch')
    const pitch = pane.getByTestId('pitch-canvas')
    await pitch.scrollIntoViewIfNeeded()
    await step('基频与置信度', 780)
    await act('notes-view')
    await act('suggest-note')
    await pitch.scrollIntoViewIfNeeded()
    await step('选用音节建议', 840)
    await photos('11-pitch')
    await act('open-pitch')
    await act('open-harmony')
    const rows = mobile ? 1 : 2
    if (!mobile) await touch(pane.locator('.harmonies button').filter({ hasText: '2 声部' }))
    await pane.getByLabel('和声音色1').selectOption('aurora-amber')
    await field(pane.getByLabel('音程 st').first(), 7)
    if (!mobile) {
      await pane.getByLabel('和声音色2').selectOption('')
      await field(pane.getByLabel('音程 st').nth(1), -5)
    }
    await step('指定和声音程和独立音色', 880)
    await photos('12-harmony')
    await act('add-harmony')
    await clips.nth(rows).waitFor()
    if (mobile) await close()
    await step('分轨编排', 900)
    await photos('13-arrangement')
    if (mobile) await touch(drawer)
    await act('inspector-track')
    await touch(pane.locator('[data-recipe="1"]'))
    await step('轨道效果', 740)
    await photos('14-effects')
    await act('inspector-master')
    await field(pane.getByLabel('目标响度', { exact: true }), -18)
    await field(pane.getByLabel('真峰上限', { exact: true }), -2)
    await step('母带响度与真峰', 930)
    await photos('15-target')
    if (mobile) await close()
    await touch(by('render'))
    await step('多轨混音', 100)
    await by('open-delivery').waitFor({ state: 'attached', timeout: 140000 })
    await idle()
    await step('生成完成', 810)
    await photos('16-master')
    await touch(page.locator('.export-top'))
    await page.locator('[data-export=flac]:enabled').waitFor()
    await step('导出与备份', 910)
    await photos('17-output')
    const archive = scanArchive((await receive(ctx, 'project', shotId)).b)
    assert.equal(archive.project.tracks.length, rows + 1)
    assert(archive.bounce.raw.some((r) => r.voice === 'aurora-lumen'))
    assert(archive.bounce.raw.some((r) => r.voice === 'aurora-amber'))
    log.pro = {
      lanes: rows + 1,
      rate: archive.bounce.master.rate,
      frames: archive.bounce.master.length,
      master: archive.bounce.master.id,
      profiles: archive.bounce.raw.map((x) => x.voice),
    }
    assert.equal(served.length, cached)
    log.afterInstallRequests = 0
    await step('保存工程 ZIP', 720)
    await close()
    await step('本机工作台', 1200)
    log.elapsedMs = Date.now() - start
  },
  {
    mobile,
    port: mobile ? 4864 : 4863,
    camera: false,
    motion: 'no-preference',
    video: true,
    externalUrl: process.env.VELA_LOCAL_URL,
  },
)
renameSync(result.file, resolve(folder, device + '-capture.webm'))
delete result.file
writeFileSync(resolve(folder, device + '-capture.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify({ elapsed: result.elapsedMs, quick: result.quick, pro: result.pro }))
