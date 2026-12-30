import { runUi } from './ui-harness.mjs'
import { signal, install, receive, scanArchive, wav } from './ui-diagnostics.mjs'
import assert from 'node:assert/strict'
const result = await runUi(
  async (ctx) => {
    const { page, context, log, by, idle, goto } = ctx
    log.fixture = 'untrained ONNX / generated 220 Hz single tone'
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, {
      timeout: 60000,
    })
    await install(ctx, 48000, true)
    await install(ctx, 40000, false)
    await goto('quick')
    await by('audio-files').setInputFiles(signal(48000, 5.6, 220, '合成测试信号.wav'))
    await page.locator('.stats-strip').waitFor({ timeout: 30000 })
    await idle()
    assert.match(await by('pick').innerText(), /40k/)
    await page.locator('[data-input=voice]').click()
    const start = Date.now()
    await by('quick-render').click()
    await by('pause-job').click({ timeout: 30000 })
    await idle()
    await page.reload()
    await idle()
    await by('jobs').click()
    await page.locator('.job[data-state=paused]').first().waitFor()
    log.pausedRestored = true
    await page.locator('dialog .dialog-head button').click()
    await context.setOffline(true)
    await page.reload()
    await idle()
    log.offline = await page.evaluate(() => !navigator.onLine)
    assert.ok(log.offline)
    await by('jobs').click()
    await page.locator('dialog .job[data-state=paused]').getByText('继续', { exact: true }).click()
    await page.keyboard.press('Escape')
    const done = async (id = 'open-delivery') => {
      const out = by(id),
        problem = page.locator('.toast.error')
      await out.or(problem).first().waitFor({ timeout: 155000 })
      if (await problem.isVisible()) throw Error(await problem.innerText())
      await idle()
    }
    await done('delivery')
    log.firstMsIncludingRestart = Date.now() - start
    await goto('duet')
    const first = page.locator('.clip').first(),
      box = await first.boundingBox()
    await page.mouse.click(box.x + box.width * 0.53, box.y + 25)
    await by('split').click()
    await page.locator('.clip').nth(1).waitFor()
    await page.locator('.desktop-shelf [data-voice]').filter({ hasText: '接口探针 48k' }).click()
    const pane = page.locator('.desktop-inspector')
    await pane.getByTestId('open-harmony').click()
    await pane.getByLabel('音程 st').fill('4')
    await pane.getByLabel('偏移 ms').fill('0')
    await pane.getByTestId('add-harmony').click()
    await page.locator('.lane-head').nth(1).waitFor()
    await page.locator('.desktop-inspector summary').filter({ hasText: '编辑音高' }).click()
    await page.locator('.pitch-editor canvas').click({ position: { x: 54, y: 58 } })
    await page.locator('.pitch-editor .mini').filter({ hasText: '移除该点' }).waitFor()
    // Change the selected revision twice. The hand-drawn pitch and harmony
    // settings must still be present in the exported project below.
    for (const hasText of ['接口探针 40k', '接口探针 48k'])
      await page.locator('.desktop-shelf [data-voice]').filter({ hasText }).click()
    await by('render').click()
    await by('cancel').click({ timeout: 30000 })
    await idle()
    await by('jobs').click()
    await page.locator('.job[data-state=cancelled]').first().waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.clip').count(), 3)
    log.cancelledWithoutEditsLost = true
    await by('render').click()
    await done()
    await by('open-delivery').click()
    const stems = scanArchive((await receive(ctx, 'stems', 'probes')).b)
    log.native = stems.filter((f) => f.file.startsWith('native/'))
    assert.ok(log.native.some((x) => x.sampleRate === 40000))
    assert.ok(log.native.some((x) => x.sampleRate === 48000))
    const project1 = scanArchive((await receive(ctx, 'project', 'probes')).b)
    const { project, bounce } = project1
    assert.equal(project.tracks.length, 2)
    assert.ok(project.tracks[0].clips[0].fadeOut > 0)
    assert.ok(project.tracks[1].clips[0].curve.length)
    const harmony = project.tracks[1].clips[0]
    assert.equal(harmony.includeBacking, false)
    assert.equal(harmony.controls.pitch, 4)
    log.harmony = {
      semitones: harmony.controls.pitch,
      retainedPitchPointsAfterVoiceChange: harmony.curve.length,
      includeBacking: harmony.includeBacking,
    }
    assert.ok(project.tracks.every((t) => t.clips.every((c) => c.binding)))
    assert.equal(bounce.raw.length, 3)
    const out = await receive(ctx, 'wav', 'probes')
    log.mix = wav(out.b, { rate: 48000, channels: 2, frames: 268800, bits: 32 })
    log.meter = bounce.meter
    await page.keyboard.press('Escape')
    const pitch = page.locator('.desktop-inspector input[aria-label=移调]')
    await pitch.press('ArrowUp')
    await by('open-delivery').waitFor({ state: 'detached' })
    await by('render').click()
    await done()
    await by('open-delivery').click()
    const pack = await receive(ctx, 'project', 'edited')
    const second = scanArchive(pack.b)
    log.reused = second.bounce.cached
    log.unchanged = second.bounce.raw.map((r, i) => r.key === bounce.raw[i].key)
    assert.deepEqual(log.unchanged, [true, true, false])
    assert.equal(log.reused, 2)
    await page.keyboard.press('Escape')
    const restoredAt = Date.now()
    log.projectBytes = pack.bytes
    await by('zip-file').setInputFiles(pack.path)
    await page
      .locator('.title-btn')
      .filter({ hasText: '副本' })
      .or(page.locator('.toast.error'))
      .first()
      .waitFor({ timeout: 90000 })
    if (await page.locator('.toast.error').count())
      throw Error(await page.locator('.toast.error').innerText())
    await idle()
    log.restoreMs = Date.now() - restoredAt
    await page.reload()
    await idle()
    await goto('studio')
    assert.equal(await page.locator('.clip').count(), 3)
    await by('open-delivery').click()
    const reloaded = await receive(ctx, 'wav', 'edited-restore')
    assert.equal(reloaded.hash, second.bounce.master.id)
    log.restoredSha256 = reloaded.hash
  },
  { port: 4786 },
)
console.log(JSON.stringify(result, null, 2))
