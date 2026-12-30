// End-to-end control tests on a gated sine wave with repeatable 1s attacks.
// No model is installed. Check changes in the archived data and exact duration.
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive, wav } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const result = await runUi(
  async (ctx) => {
    const { page, by, log, idle, goto, snap } = ctx
    page.setDefaultTimeout(16500)
    const pane = page.locator('.desktop-inspector .inspector'),
      dlg = page.locator('dialog[open]')
    const note = (s) => {
      ;(log.steps ??= []).push(s)
      console.log(s)
    }
    const act = (key) => pane.getByTestId(key).click()
    const field = (name, root = pane) => root.getByLabel(name, { exact: true })
    const button = (name, root = pane) => root.getByRole('button', { name, exact: true })
    const put = async (el, v) => {
      await el.fill(String(v))
      await el.blur()
    }
    const set = (name, v, root = pane) => put(field(name, root), v)
    const close = async () => {
      await page.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
    }
    const loadBackup = async (name) => {
      await page.locator('.export-top').click()
      const x = scanArchive((await receive(ctx, 'project', 'phrase-' + name)).b)
      await close()
      return x
    }
    const rate = 40000,
      n = rate * 4.2
    const input = signal(rate, 4.2, 213, '重复能量脉冲.wav')
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        p = t % 1
      const u = Math.min(1, Math.max(0, (p - 0.19) / 0.012), Math.max(0, (0.95 - p) / 0.026))
      const gain = 0.02 + u * 0.98
      input.buffer.writeInt16LE(Math.round(input.buffer.readInt16LE(44 + i * 2) * gain), 44 + i * 2)
    }
    const chooser = page.waitForEvent('filechooser')
    await by('import').click()
    await (await chooser).setFiles(input)
    await page.locator('.stats-strip').waitFor()
    await idle()
    await goto('studio')
    const clips = page.locator('.clip')
    await clips.first().waitFor()
    await act('open-pitch')
    await field('音高缩放').selectOption('4')
    await set('查看位置', 0.25)
    await button('控制点').click()
    await set('弯音', 1.8)
    await set('查看位置', 0.76)
    await button('控制点').click()
    await field('音高缩放').selectOption('1')
    const saved = field('选取控制点')
    assert((await saved.locator('option').count()) >= 2)
    await saved.selectOption({ index: 0 })
    await set('素材采样点', 21000)
    assert.equal(+(await field('素材采样点').inputValue()), 21000)
    await set('颤音速率', 5.8)
    await button('移除该点').click()
    await button('清除').click()
    assert(await button('清除').isDisabled())
    const dry = pane.getByRole('switch', { name: '应用原声调音' })
    await dry.click()
    if ((await dry.getAttribute('aria-checked')) !== 'true') await dry.click()
    note('F0 zoom and pan, manual point positions, deletion and reset')
    await act('notes-view')
    await field('目标 Hz').waitFor()
    const notes = pane.locator('input[aria-label^="音节 /"]')
    const total = Number(await notes.getAttribute('max'))
    assert(total >= 3)
    await put(notes, 2)
    await button('上个音节').click()
    assert.equal(+(await notes.inputValue()), 1)
    await button('下个音节').click()
    assert.equal(+(await notes.inputValue()), 2)
    await set('范围 ±st', 3.5)
    await set('目标 Hz', 220)
    await set('修正强度', 0.77)
    await set('音节颤速', 5.7)
    await button('还原音节').click()
    await set('音节分界', 0.38)
    await act('cut-note')
    assert(+(await notes.getAttribute('max')) > total)
    await button('清除本片段音节编辑').click()
    assert.equal(+(await notes.getAttribute('max')), total)
    await act('suggest-note')
    await act('open-pitch')
    log.notes = total
    note('stable notes, target, amount, split, reset, undoable recommendation')
    await by('arrange').click()
    await by('toggle-loop').click()
    await set('循环起点 s', 0.4, dlg)
    await set('循环终点 s', 3.4, dlg)
    await button('清除区域', dlg).click()
    await field('标记名称', dlg).fill('对齐处')
    await by('mark').click()
    await put(dlg.locator('.mark-list input').first(), 1.28)
    await dlg.locator('.mark-list button').filter({ hasText: '对齐处' }).click()
    if (!(await dlg.count())) await by('arrange').click()
    await close()
    await pane.locator('.rhythm summary').click()
    const attacks = pane.locator('input[aria-label^="瞬态 /"]')
    const count = Number(await attacks.getAttribute('max'))
    assert(count >= 3)
    await put(attacks, 2)
    await field('对齐目标').selectOption({ index: 1 })
    const elastic = pane.getByRole('switch', { name: '弹性对齐，保持两端' })
    await elastic.click()
    await act('align')
    await clips.nth(1).waitFor()
    const backup = await loadBackup('aligned')
    const parts = backup.project.tracks[0].clips
    assert.equal(parts.length, 2)
    const [a, b] = parts
    assert.equal(a.from, 0)
    assert.equal(b.until, n)
    assert.equal(a.until, b.from)
    assert.equal(b.at, backup.project.markers[0].at)
    assert(a.speed >= 0.5 && a.speed <= 2 && b.speed >= 0.5 && b.speed <= 2)
    const duration = a.until / rate / a.speed + (n - b.from) / rate / b.speed
    assert(Math.abs(duration - 4.2) < 0.00003)
    assert.equal(backup.project.loop, false)
    log.alignment = {
      count,
      originalFrames: n,
      sourceSample: b.from,
      marker: b.at,
      speeds: [a.speed, b.speed],
      duration,
    }
    note('transient to user marker, elastic split keeps source points and both ends')
    await by('arrange').click()
    await dlg.getByTitle('移除标记').click()
    await button('全选可见', dlg).click()
    await close()
    await act('inspector-track')
    await act('open-automation')
    for (const [pos, val] of [
      [0.25, -3.5],
      [2.1, -1.5],
    ]) {
      await set('自动化位置 s', pos)
      await set('自动化增益', val)
      await act('write-automation')
    }
    // The first non-zero point automatically adds the start-of-track anchor.
    assert.equal(await field('已有自动化点').locator('option').count(), 4)
    await field('已有自动化点').selectOption({ index: 2 })
    await button('移除').click()
    assert.equal(await field('已有自动化点').locator('option').count(), 3)
    await button('播放头').click()
    await button('清除此条自动化').click()
    assert.equal(await field('已有自动化点').count(), 0)
    await act('open-automation')
    await set('轨道增益 1', -2, page)
    await snap('rhythm-aligned')
    await by('render').click()
    await by('open-delivery').waitFor({ timeout: 120000 })
    await idle()
    await by('open-delivery').click()
    const out = await receive(ctx, 'wav', 'phrase-render')
    log.wav = { ...wav(out.b, { rate, frames: n, bits: 32, channels: 2 }), sha256: out.hash }
    const zip = scanArchive((await receive(ctx, 'project', 'phrase-complete')).b)
    assert.equal(zip.bounce.master.id, out.hash)
    assert.equal(zip.project.markers.length, 0)
    assert.equal(zip.project.tracks[0].gain, -2)
    assert.equal(zip.project.tracks[0].automation?.gain.length ?? 0, 0)
    await close()
    note('remove and clear automation, final 168000 stereo PCM frames and master hash verified')
  },
  { port: 4866 },
)
writeFileSync(join(folder, 'phrases.json'), JSON.stringify(result, null, 2) + '\n')
