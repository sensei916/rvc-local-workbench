// Multiple real input controls and queue changes in a disposable workstation.
// The duplicate visible file names deliberately have different audio bytes.
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, scanArchive } from './ui-diagnostics.mjs'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const result = await runUi(
  async (ctx) => {
    const { page, by, log, idle, goto, snap } = ctx
    page.setDefaultTimeout(14000)
    const el = (k) => page.locator(k),
      shelf = el('.desktop-shelf'),
      dlg = el('dialog[open]')
    const clips = el('.clip'),
      lanes = el('.lane-head')
    const btn = (text, root = page) => root.getByRole('button', { name: text, exact: true })
    const title = (text, root = page) => root.getByTitle(text, { exact: true })
    const drawer = (n) => shelf.locator('[data-drawer="' + n + '"]').click()
    const step = (s) => {
      ;(log.steps ??= []).push(s)
      console.log(s)
    }
    const input = async (node, files) => {
      const [picker] = await Promise.all([page.waitForEvent('filechooser'), node.click()])
      await picker.setFiles(files)
    }
    const add = async (node, seq, expected, rate = 48000) => {
      await input(node, signal(rate, 3.25, 130 + seq * 21, '同名素材.wav'))
      await lanes.nth(expected - 1).waitFor()
      await idle()
      assert.equal(await lanes.count(), expected)
    }
    const close = async () => {
      await page.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
    }
    const read = async (name) => {
      await el('.export-top').click()
      const s = scanArchive((await receive(ctx, 'project', 'cabinet-' + name)).b)
      await close()
      return s.project
    }
    const initial = () => el('.surface.studio').waitFor()
    await goto('studio')
    await drawer(1)
    await btn('导入音频', shelf).waitFor()
    await add(el('.empty-cta'), 0, 1, 44100)
    await title('吸附到十六分音符').click()
    const trim = async (edge, dx) => {
      const node = clips.first().locator('.trim.' + edge)
      await node.scrollIntoViewIfNeeded()
      const b = await node.boundingBox()
      const x = b.x + b.width / 2,
        y = b.y + b.height * 0.45
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx, y, { steps: 10 })
      await page.mouse.up()
    }
    await title('放大').click()
    await trim('start', 47)
    await trim('end', -54)
    const trimmed = (await read('trim')).tracks[0].clips[0]
    assert(trimmed.from > 0)
    assert(trimmed.until < 44100 * 3.25)
    log.trim = { from: trimmed.from, until: trimmed.until }
    await title('复制片段').click()
    await clips.nth(1).waitFor()
    await title('移除片段').click()
    assert.equal(await clips.count(), 1)
    const original = (await read('copy')).tracks[0].clips[0]
    assert.deepEqual([original.from, original.until], [trimmed.from, trimmed.until])
    step('front and end trims, duplicate, remove, archived native sample boundaries')
    await drawer(1)
    await add(title('添加音轨', shelf), 1, 2)
    await add(btn('添加独立伴奏', shelf), 2, 3)
    await add(btn('加伴奏'), 3, 4)
    await add(btn('导入音轨'), 4, 5)
    await drawer(1)
    assert.equal(await shelf.locator('.media-item').count(), 5)
    await btn('监听', shelf).first().click()
    await page.waitForTimeout(190)
    await el('.empty-track').click()
    await lanes.nth(5).waitFor()
    await lanes.last().locator('.track-title').click()
    await el('.desktop-inspector').getByTestId('inspector-track').click()
    await btn('移除轨道', el('.desktop-inspector')).click()
    assert.equal(await lanes.count(), 5)
    const multi = await read('multi')
    assert.equal(multi.sources.length, 5)
    assert.equal(new Set(multi.sources.map((s) => s.id)).size, 5)
    assert.equal(multi.tracks.filter((t) => t.role === 'backing').length, 2)
    log.sources = multi.sources.map((s) => ({ rate: s.rate, hash: s.id, length: s.length }))
    step('five equal filenames, two independent backings, add and remove empty track')
    await lanes.first().locator('.track-title').click()
    await by('arrange').click()
    await title('下移', dlg.locator('[data-track-order="0"]')).click()
    await dlg.locator('[data-track-order="1"] .text-btn').click()
    await dlg.waitFor({ state: 'detached' })
    await by('arrange').click()
    const target = dlg.getByLabel('复制到轨道')
    await target.selectOption({ index: 1 })
    await by('copy-lane').click()
    await dlg.waitFor({ state: 'detached' })
    assert.equal((await read('sibling')).tracks[0].clips.length, 2)
    await goto('duet')
    const c = clips.nth(1)
    await c.scrollIntoViewIfNeeded()
    const b = await c.boundingBox()
    await page.mouse.click(b.x + b.width * 0.43, b.y + b.height * 0.4)
    await el('.duet-tools input[type=range]').fill('143')
    const total = await clips.count()
    await btn('在此换声').click()
    await page.waitForFunction((n) => document.querySelectorAll('.clip').length === n + 1, total)
    const split = await read('handoff')
    log.duet = split.tracks.flatMap((t) => t.clips.map((c) => [c.fadeIn, c.fadeOut]))
    // Crossfades are symmetric around an actual source frame. At 44.1 kHz
    // a request for 143 ms spans exactly 6,306 frames, or 142.993... ms.
    const overlap = Math.round((143 / 2000) * 44100) * 2
    const pair = split.tracks[0].clips.slice(-2)
    assert.equal(pair[0].until - pair[1].from, overlap)
    assert.equal(pair[0].fadeOut, (overlap * 1000) / 44100)
    assert.equal(pair[1].fadeIn, pair[0].fadeOut)
    step('lane reorder, copy to existing sibling and 143 ms duet crossfade')
    await goto('studio')
    await drawer(2)
    await shelf.locator('.media-item').first().waitFor()
    await title('新建工程', shelf).click()
    await el('.surface.quick').waitFor()
    await idle()
    await goto('studio')
    await drawer(1)
    await add(btn('导入音频', shelf), 6, 1)
    await drawer(2)
    await shelf.locator('.media-item').filter({ hasText: '5 轨' }).first().click()
    await idle()
    await initial()
    await lanes.nth(4).waitFor()
    assert.equal(await lanes.count(), 5)
    await drawer(2)
    await btn('打开工程库', shelf).click()
    const pane = el('.queue-panel')
    const jobs = (k) => pane.locator('.job[data-state="' + k + '"]')
    await btn('暂停后续任务', pane).click()
    await input(by('batch'), [
      signal(44100, 1.8, 111, '并行 A.wav'),
      signal(48000, 1.7, 177, '并行 B.wav'),
    ])
    await jobs('queued').nth(1).waitFor({ timeout: 45000 })
    await idle()
    await btn('暂停', jobs('queued').first()).click()
    await jobs('paused').first().waitFor()
    await btn('取消', jobs('queued').first()).click()
    await jobs('cancelled').first().waitFor()
    await page.reload()
    await idle()
    await goto('projects')
    await jobs('paused').first().waitFor()
    await jobs('cancelled').first().waitFor()
    assert.equal(await jobs('paused').count(), 1)
    assert.equal(await jobs('cancelled').count(), 1)
    await snap('cabinet-queue')
    await btn('继续', jobs('paused').first()).click()
    if (await btn('继续排队', pane).count()) await btn('继续排队', pane).click()
    await jobs('done').first().waitFor({ timeout: 78000 })
    assert.equal(await jobs('cancelled').count(), 1)
    step('drawer opens another saved project; pause, cancellation and single resume survive reload')
  },
  { port: 4869 },
)
writeFileSync(join(folder, 'cabinet.json'), JSON.stringify(result, null, 2) + '\n')
