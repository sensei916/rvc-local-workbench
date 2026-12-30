// Cross-mode limits and on-disk values using privately generated interface
// fixtures only. Never use the silent/untrained graphs to judge sound quality.
import { runUi, folder } from './ui-harness.mjs'
import { install, signal, receive, scanArchive } from './ui-diagnostics.mjs'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const result = await runUi(
  async (ctx) => {
    const { by, page, log, goto, idle, snap } = ctx
    page.setDefaultTimeout(18000)
    const panel = page.locator('.desktop-inspector .inspector'),
      dlg = page.locator('dialog[open]')
    const field = (host, name) =>
      ['处理风格', '智能调音风格', '轨道编组'].includes(name)
        ? host.getByLabel(name)
        : host.getByLabel(name, { exact: true })
    const button = (host, name) => host.getByRole('button', { name, exact: true })
    const set = async (host, name, value) => {
      const el = field(host, name)
      await el.fill(String(value))
      await el.blur()
      assert.equal(+(await el.inputValue()), value, name)
    }
    const tab = async (name) => panel.getByTestId('inspector-' + name).click()
    const flip = async (host, name, desired) => {
      const node = host.getByRole('switch', { name, exact: true })
      const on = async () => (await node.getAttribute('aria-checked')) === 'true'
      if ((await on()) !== desired) await node.click()
      assert.equal(await on(), desired)
    }
    const close = async () => {
      await page.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
    }
    const note = (s) => {
      console.log(s)
      ;(log.steps ??= []).push(s)
    }
    log.fixture = 'Privately generated untrained ONNX graph and sine. Functional control test only.'
    log.release = await page.evaluate(
      async () => (await (await fetch('offline-assets.json')).json()).release,
    )
    await install(ctx, 40000, true)
    await goto('quick')
    const picker = page.waitForEvent('filechooser')
    await page.locator('.empty-take .primary').click()
    await (await picker).setFiles(signal(44100, 3.9, 187, '参数校准.wav'))
    await page.locator('.stats-strip').waitFor()
    await idle()
    await page.locator('[data-input=song]').click()
    await by('subtle').click()
    await page.getByTitle('撤销上次编辑').click()
    await page.locator('[data-input=song]').click()
    await by('customize').click()
    await field(dlg, '处理风格').selectOption('song')
    await flip(dlg, '保留分离的伴奏', false)
    await flip(dlg, '保留分离的伴奏', true)
    for (const label of ['响度归一', '真峰限幅']) {
      await flip(dlg, label, false)
      await flip(dlg, label, true)
    }
    for (const [key, v] of Object.entries({
      动态跟随: 0.78,
      检索强度: 0.3,
      音域适配: 0.46,
      音域修正: 0.25,
      滤波半径: 3,
      移调: -1.7,
      片段增益: -60,
      伴奏增益: -61.5,
      目标响度: -34.5,
    }))
      await set(dlg, key, v)
    const style = await field(dlg, '处理风格').locator('option:checked').innerText()
    await button(dlg, '完成').click()
    await goto('studio')
    await tab('clip')
    const voice = await field(panel, '片段声线').inputValue()
    assert(voice)
    const seen = (log.crossMode = {})
    for (const key of ['片段增益', '伴奏', '移调'])
      seen[key] = +(await field(panel, key).inputValue())
    const proStyle = await field(panel, '智能调音风格').locator('option:checked').innerText()
    seen['风格'] = proStyle
    await tab('master')
    seen['目标响度'] = +(await field(panel, '目标响度').inputValue())
    console.log('Quick to Pro', seen)
    writeFileSync(
      join(folder, 'parameter-readback.json'),
      JSON.stringify(
        {
          release: log.release,
          values: seen,
          expected: { 片段增益: -60, 伴奏: -61.5, 移调: -1.7, 目标响度: -34.5, 风格: style },
        },
        null,
        2,
      ) + '\n',
    )
    assert.deepEqual(seen, { 片段增益: -60, 伴奏: -61.5, 移调: -1.7, 目标响度: -34.5, 风格: style })
    note('Quick/Pro agree on level, target, style and fractional pitch')
    await set(panel, 'BPM', 92)
    await set(panel, '每小节拍数', 3)
    for (const label of ['响度归一', '真峰限幅']) {
      await flip(panel, label, false)
      await flip(panel, label, true)
    }
    await set(panel, '目标响度', -17)
    await tab('clip')
    await set(panel, '片段增益', -3.5)
    await flip(panel, '保留伴奏', false)
    await flip(panel, '分离混合歌曲', false)
    await flip(panel, '分离混合歌曲', true)
    await flip(panel, '保留伴奏', true)
    await set(panel, '伴奏', -9)
    await field(panel, '智能调音风格').selectOption('smooth')
    await button(panel, '恢复智能').click()
    await panel.locator('summary').filter({ hasText: '音域与音色' }).click()
    for (const [k, v] of Object.entries({
      动态跟随: 0.74,
      检索强度: 0.23,
      辅音保护: 0.24,
      音域适配: 0.4,
      音域修正: 0.33,
      滤波半径: 4,
      移调: 1.3,
    }))
      await set(panel, k, v)
    await button(panel, '存预设').click()
    await set(panel, '滤波半径', 2)
    await button(panel, '套用预设').click()
    assert.equal(await field(panel, '滤波半径').inputValue(), '4')
    await field(panel, '片段声线').selectOption('')
    await set(panel, '原声移调', -0.9)
    await field(panel, '片段声线').selectOption(voice)
    await button(panel, '套用预设').click()
    await set(panel, '源起点 s', 0.2)
    await set(panel, '源终点 s', 3.7)
    await button(panel, '恢复原长').click()
    assert.equal(+(await field(panel, '源起点 s').inputValue()), 0)
    for (const [name, v] of Object.entries({
      '速度 · 保持音高': 1.04,
      '淡入 ms': 49,
      '淡出 ms': 39,
    }))
      await set(panel, name, v)
    note('scene reset, preset restore, clip boundaries, speed and envelopes')
    await tab('track')
    await field(panel, '轨道名').fill('三拍子校验')
    await field(panel, '轨道名').blur()
    await button(panel, '颜色3').click()
    await field(panel, '轨道类型').selectOption({ index: 2 })
    await set(panel, '音量', -1)
    await set(panel, '声像', 0.12)
    await field(panel, '轨道编组').selectOption('+')
    await set(panel, '组音量', -4)
    await flip(panel, '编组静音', true)
    await flip(panel, '编组静音', false)
    await panel.locator('[data-recipe="1"]').click()
    const liveFx = panel.locator('input[type=range]:enabled')
    const edited = (log.editedFx = [])
    for (const node of await liveFx.all()) {
      const name = await node.getAttribute('aria-label')
      if (!(await node.isVisible()) || ['音量', '声像', '混响发送', '组音量'].includes(name))
        continue
      const old = await node.inputValue()
      await node.press('ArrowLeft')
      if ((await node.inputValue()) === old) await node.press('ArrowRight')
      assert.notEqual(await node.inputValue(), old)
      edited.push(name)
    }
    note('lane name, color, role, group level, mute, pan, recipe and FX')
    await page.locator('.export-top').click()
    await dlg.getByTestId('project-export').waitFor()
    let s = scanArchive((await receive(ctx, 'project', 'parameters-unrendered')).b)
    const p = s.project,
      t = p.tracks[0],
      c = t.clips[0]
    assert.equal(p.meter, 3)
    assert.equal(p.bpm, 92)
    assert.equal(t.name, '三拍子校验')
    assert.equal(t.pan, 0.12)
    assert.equal(p.groups[0].gain, -4)
    assert.equal(p.groups[0].mute, false)
    assert.equal(c.mode, 'song')
    assert.equal(c.controls.pitch, 1.3)
    assert.equal(c.controls.filterRadius, 4)
    assert.equal(c.backingDb, -9)
    assert.equal(c.fadeIn, 49)
    assert.equal(c.fadeOut, 39)
    assert.equal(c.speed, 1.04)
    log.parameters = {
      controls: c.controls,
      bpm: p.bpm,
      meter: p.meter,
      role: t.role,
      pan: t.pan,
      group: p.groups[0].gain,
      style: c.scene,
    }
    await button(dlg, '生成混音').click()
    await idle()
    await by('open-delivery').waitFor({ timeout: 125000 })
    await by('open-delivery').click()
    await dlg.locator('summary').filter({ hasText: '本次实际使用的调音参数' }).click()
    await dlg.locator('details .note').first().waitFor()
    for (const label of ['混音', '原声 1', '换声 1', '伴奏 1']) {
      await button(dlg, label).click()
      await page.waitForTimeout(280)
    }
    await snap('parameters-playback')
    const master = scanArchive((await receive(ctx, 'project', 'parameters-on-disk')).b).bounce
    assert(master.master.length > 0)
    assert(master.raw[0].backing)
    log.master = master.master
    await close()
    note('explicit synthetic graph for separation, four listen targets, project round trip')
  },
  { port: 4865 },
)
writeFileSync(join(folder, 'parameters.json'), JSON.stringify(result, null, 2) + '\n')
