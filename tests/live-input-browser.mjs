// Deliberately end the mock microphone track in a disposable Chromium
// context. A real cable disconnect still needs a physical hardware test.
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive } from './ui-diagnostics.mjs'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const report = await runUi(
  async (ctx) => {
    const { page, log, by, idle, goto, snap } = ctx
    page.setDefaultTimeout(13500)
    const el = (s) => page.locator(s),
      dlg = el('dialog[open]')
    const button = (name, root = page) => root.getByRole('button', { name, exact: true })
    const check = (s) => {
      console.log(s)
      ;(log.steps ??= []).push(s)
    }
    await page.evaluate(() => {
      const md = navigator.mediaDevices
      const obtain = md.getUserMedia.bind(md)
      window.testMicTracks = []
      md.getUserMedia = async (request) => {
        const stream = await obtain(request)
        window.testMicTracks.push(stream.getAudioTracks()[0])
        return stream
      }
    })
    await by('record').click()
    await page.waitForFunction(
      () => document.querySelector('[data-testid=stop-record]')?.disabled === false,
    )
    await page.waitForTimeout(1050)
    await page.evaluate(() => {
      const t = window.testMicTracks[0]
      t.stop()
      t.dispatchEvent(new Event('ended'))
    })
    const reconnect = button('重新连接默认输入', dlg)
    await reconnect.waitFor()
    assert(await button('继续', dlg).isDisabled())
    const text = () => dlg.locator('.record-box h2').innerText()
    const stopped = await text()
    await page.waitForTimeout(420)
    assert.equal(await text(), stopped)
    await snap('mic-drop')
    await reconnect.click()
    await reconnect.waitFor({ state: 'hidden' })
    await button('继续', dlg).click()
    await page.waitForTimeout(880)
    const resumed = await text()
    assert.notEqual(stopped, resumed)
    await by('save-take').click()
    await dlg.waitFor({ state: 'detached' })
    log.mic = {
      stopped,
      resumed,
      states: await page.evaluate(() => window.testMicTracks.map((t) => t.readyState)),
    }
    assert.deepEqual(log.mic.states, ['ended', 'ended'])
    await goto('projects')
    await by('discard-take').click()
    await button('取消', el('.take-item')).click()
    await page.reload()
    await idle()
    await goto('projects')
    await by('recover-take').click()
    await el('.stats-strip').waitFor()
    await idle()
    check(
      'disconnection event, automatic pause, reacquire, cancellation of deletion, recovered draft',
    )
    await by('settings').click()
    await dlg.waitFor()
    await page.mouse.click(4, 5)
    await dlg.waitFor({ state: 'detached' })
    const seek = el('.transport-v2 input[aria-label="播放位置"]')
    await seek.focus()
    await seek.press('End')
    await page.waitForTimeout(130)
    log.mic.seek = +(await seek.inputValue())
    assert(log.mic.seek > 1)
    await seek.press('Home')
    await page.waitForTimeout(130)
    assert.equal(+(await seek.inputValue()), 0)
    await goto('studio')
    await el('.export-top').click()
    const saved = scanArchive((await receive(ctx, 'project', 'mic-draft')).b).project
    const s = saved.sources[0]
    assert(s.length / s.rate > 1)
    log.recording = { length: s.length, rate: s.rate, hash: s.id }
    await page.keyboard.press('Escape')
    await dlg.waitFor({ state: 'detached' })
    await goto('quick')
    const input = signal(40000, 4.2, 213, '合成重音.wav')
    for (let i = 0; i < 168000; i++) {
      const p = (i / 40000) % 1
      if (p < 0.19 || p > 0.95) input.buffer.writeInt16LE(0, 44 + i * 2)
    }
    await by('audio-files').setInputFiles(input)
    await el('.hero-audio h2').filter({ hasText: '合成重音' }).waitFor()
    await idle()
    await goto('studio')
    const pane = el('.desktop-inspector .inspector')
    const act = (id) => pane.getByTestId(id).click()
    const notes = pane.locator('input[aria-label^="音节 /"]')
    await act('open-pitch')
    await act('notes-view')
    await notes.waitFor()
    assert(+(await notes.getAttribute('max')) >= 3)
    await notes.click()
    await notes.fill('3')
    await notes.press('Enter')
    assert.equal(+(await notes.inputValue()), 3)
    await act('open-pitch')
    await act('open-harmony')
    const gain = pane.getByLabel('声部 dB')
    await gain.fill('-11.5')
    await gain.blur()
    await act('add-harmony')
    await el('.clip').nth(1).waitFor()
    await el('.export-top').click()
    const remade = scanArchive((await receive(ctx, 'project', 'mic-companion')).b).project
    assert.equal(remade.tracks[1].gain, -11.5)
    log.harmonyGain = remade.tracks[1].gain
    await page.keyboard.press('Escape')
    await dlg.waitFor({ state: 'detached' })
    await goto('quick')
    const previous = el('.recent-item').filter({ hasText: '录音' })
    await previous.first().click()
    await idle()
    await goto('studio')
    await el('.export-top').click()
    const fromShelf = scanArchive((await receive(ctx, 'project', 'mic-recent')).b).project
    assert.equal(fromShelf.sources[0].id, s.id)
    check('dismiss via backdrop, keyboard seek, note number, per-voice level and reopen by Recent')
  },
  { port: 4872 },
)
writeFileSync(join(folder, 'mic-return.json'), JSON.stringify(report, null, 2) + '\n')
