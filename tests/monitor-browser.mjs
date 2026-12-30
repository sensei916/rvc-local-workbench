// Production signal transport, audition range, snapshot restore and queue.
import { runUi, folder } from './ui-harness.mjs'
import { signal, sha, receive, scanArchive } from './ui-diagnostics.mjs'
import { join } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const result = await runUi(
  async (ctx) => {
    const { by, page, log, idle, goto, snap } = ctx
    page.setDefaultTimeout(17500)
    const sel = (t) => page.locator(t),
      dlg = sel('dialog[open]'),
      clips = sel('.clip')
    const note = (s) => {
      ;(log.steps ??= []).push(s)
      console.log(s)
    }
    const btn = (name, root = page) => root.getByRole('button', { name, exact: true })
    const title = (name, root = page) => root.getByTitle(name, { exact: true })
    const close = async () => {
      await page.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
    }
    const pick = async (node, file) => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), node.click()])
      await chooser.setFiles(file)
    }
    const mic = async (open, keep) => {
      await open.click()
      await by('stop-record').waitFor()
      await dlg.locator('[data-testid="stop-record"]:enabled').waitFor()
      await by(keep ? 'save-take' : 'discard-record').click()
      await dlg.waitFor({ state: 'detached' })
      await idle()
    }
    await goto('speech')
    await btn('填入示例').click()
    const voice = sel('.surface.speech select')
    await voice.first().selectOption({ index: 1 })
    await voice.nth(1).selectOption({ index: 1 })
    for (const [name, value] of [
      ['语速', 127],
      ['语调', 38],
    ])
      await page.getByLabel(name, { exact: true }).fill(String(value))
    await mic(btn('打开麦克风'), false)
    await btn('回到创作').click()
    await sel('.surface.quick').waitFor()
    note('speech parameters and microphone discard')
    await by('signal').click()
    await sel('.stats-strip').waitFor()
    await idle()
    const source = signal(48000, 11.4, 162, '监听原音.wav')
    await pick(btn('另开音频'), source)
    await sel('.hero-audio h2').filter({ hasText: '监听原音' }).waitFor()
    await idle()
    await title('播放或暂停').click()
    await sel('.wave-area').click({ position: { x: 65, y: 18 } })
    await page.waitForTimeout(220)
    await title('播放或暂停').click()
    await title('回到开头').click()
    await title('前进 5 秒').click()
    await title('静音或恢复').click()
    await title('静音或恢复').click()
    await page.getByLabel('监听音量', { exact: true }).fill('0.43')
    const afm = sel('[data-tone=aurora-lumen]')
    await afm.click()
    await by('approve-download').click()
    await sel('[data-tone=aurora-lumen][aria-pressed=true]').waitFor({ timeout: 48000 })
    await idle()
    await sel('[data-input=song]').click()
    await btn('这是独立干声，切换到人声模式').click()
    assert.equal(await sel('[data-input=voice]').getAttribute('aria-pressed'), 'true')
    note('wave seek, forward and rewind, monitoring level and correction of a wrong source type')
    await goto('studio')
    await clips.first().waitFor()
    await mic(title('录音'), true)
    await btn('对比试听').click()
    await dlg.locator('.preview-wave').click({ position: { x: 200, y: 16 } })
    const start = dlg.getByLabel('试听起点', { exact: true })
    await start.fill('.82')
    assert.equal(+(await start.inputValue()), 0.82)
    await by('run-preview').click()
    await idle()
    await dlg.locator('button').filter({ hasText: 'A ·' }).click()
    await btn('采用选中声线生成全长', dlg).click()
    await by('open-delivery').waitFor({ timeout: 120000 })
    await idle()
    const monitor = page.getByLabel('监听轨道', { exact: true })
    const master = await monitor.locator('option').first().getAttribute('value')
    await monitor.selectOption({ index: 1 })
    assert.notEqual(await monitor.inputValue(), master)
    await monitor.selectOption(master)
    await by('compare').click()
    await by('save-A').click()
    await by('monitor-A').waitFor()
    await by('restore-A').click()
    await dlg.waitFor({ state: 'detached' })
    await idle()
    await goto('studio')
    await clips.first().waitFor()
    await btn('试听').click()
    await by('run-preview').waitFor()
    await close()
    await page.locator('.export-top').click()
    const p = scanArchive((await receive(ctx, 'project', 'monitor-copy')).b)
    assert.equal(p.bounce.master.id, master)
    assert.equal(p.project.tracks.length, 1)
    log.master = master
    await close()
    note('10s audition, adopt and render 11.4s, monitor sources, restore snapshot as copy')
    await by('jobs').click()
    const job = dlg.locator('.job[data-state=done]').first()
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      title('下载母带', job).click(),
    ])
    assert.equal(await file.failure(), null)
    assert.equal(sha(readFileSync(await file.path())), master)
    await btn('打开', job).click()
    await dlg.waitFor({ state: 'detached' })
    await idle()
    await by('jobs').click()
    const doneCount = await dlg.locator('.job[data-state=done]').count()
    await title('移出队列', job).click()
    await page.waitForFunction(
      (n) => document.querySelectorAll('dialog .job[data-state=done]').length === n - 1,
      doneCount,
    )
    await close()
    await goto('studio')
    await sel('.clip').first().waitFor()
    await snap('monitor-job-copy')
    await sel('.export-top').click()
    const out = await receive(ctx, 'wav', 'monitor-restored')
    assert.equal(out.hash, master)
    assert.equal(out.bytes, 44 + 8 * 48000 * 11.4)
    log.bytes = out.bytes
    note('removing a queue item preserves the project and identical WAV')
  },
  { port: 4868 },
)
writeFileSync(join(folder, 'monitor.json'), JSON.stringify(result, null, 2) + '\n')
