// Cross-check the legacy entry and Aurora's read-only access to historical
// renders. No real speech or starter model is used, only tests/fixtures.py.
import { runUi, probes, folder } from './ui-harness.mjs'
import { signal, sha, receive, scanArchive } from './ui-diagnostics.mjs'
import { writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
const report = await runUi(
  async (ctx) => {
    const { page, by, url, idle, log, goto } = ctx
    page.setDefaultTimeout(15500)
    const sel = (q) => page.locator(q),
      dlg = sel('dialog[open]')
    const wait = () => sel('.app[data-inferring=false]').waitFor({ timeout: 110000 })
    const button = (name, host = dlg) => host.getByRole('button', { name, exact: true })
    const mark = (s) => {
      ;(log.steps ??= []).push(s)
      console.log(s)
    }
    const download = async (node) => {
      const [d] = await Promise.all([
        page.waitForEvent('download', { timeout: 32000 }),
        node.click(),
      ])
      assert.equal(await d.failure(), null)
      return readFileSync(await d.path())
    }
    const close = async () => {
      await page.keyboard.press('Escape')
      await dlg.waitFor({ state: 'detached' })
    }
    await page.goto(url + '?classic&rvc')
    await sel('.voice').first().waitFor()
    await wait()
    const pack = () => sel('button.topicon[title="引擎与模型"]').click()
    await pack()
    const enable = dlg.locator('input[type=checkbox]').first()
    const pick = dlg.locator('input[type=file][multiple]')
    assert(await pick.isDisabled())
    await enable.check()
    assert(await pick.isEnabled())
    const files = [
      'rmvpe.onnx',
      'hubert.onnx',
      'Kim_Vocal_2.onnx',
      'probe.onnx',
      'retrieval.bin',
    ].map((key) => ({
      name: key === 'probe.onnx' ? '本机接口夹具.onnx' : key,
      mimeType: 'application/octet-stream',
      buffer: readFileSync(join(probes, key)),
    }))
    await pick.setInputFiles(files)
    await wait()
    await dlg.locator('h4').filter({ hasText: '本机接口夹具' }).waitFor({ timeout: 44000 })
    const synthetic = signal(40000, 2.6, 193, '本机接口校准.wav')
    await dlg.locator('input[type=file][accept="audio/*"]').setInputFiles(synthetic)
    await wait()
    const exported = unzipSync(await download(button('导出模型包')))
    const rows = Object.values(exported).map((f) => sha(f))
    assert(rows.includes(sha(files[3].buffer)) && rows.includes(sha(files[4].buffer)))
    log.modelFiles = rows
    await close()
    await wait()
    assert.equal(await sel('.voice').count(), 62)
    mark(
      'classic local rights gate, five untrained files, private sample and digest-matched package',
    )
    const local = sel('.voice').filter({ hasText: '本机接口夹具' })
    await local.locator('.portrait').click()
    await local.locator('.hear').click()
    await wait()
    const picker = page.waitForEvent('filechooser')
    await sel('.drop').click()
    await (await picker).setFiles(synthetic)
    await sel('.doctor').waitFor({ timeout: 45000 })
    await wait()
    const run = sel('.convert')
    if ((await run.innerText()).includes('试听')) await sel('.runRow .toggle').click()
    await run.click()
    await sel('.export:enabled').waitFor({ timeout: 150000 })
    await wait()
    mark('end-to-end legacy compatibility with untrained local fixture')
    const hist = () => sel('button.topicon[title="本地历史"]').click()
    await hist()
    const row = dlg.locator('.historyRow').first()
    await row.getByTitle('回放').click()
    await dlg.waitFor({ state: 'detached' })
    await wait()
    await hist()
    const first = await download(row.getByTitle('下载'))
    assert.equal(first.toString('ascii', 0, 4), 'RIFF')
    const id = (log.original = sha(first))
    await row.getByTitle('恢复设置').click()
    await dlg.waitFor({ state: 'detached' })
    await wait()
    mark('legacy saved history, playback, download, and restore')
    await page.goto(url)
    await idle()
    await by('settings').click()
    await button('旧版生成历史').click()
    const copy = button('打开为新工程').first()
    await copy.waitFor()
    const repeated = await download(dlg.getByTitle('下载').first())
    assert.equal(sha(repeated), id)
    await copy.click()
    await dlg.waitFor({ state: 'detached' })
    await idle()
    await goto('studio')
    await sel('.clip').first().waitFor()
    await sel('.export-top').click()
    const s = scanArchive((await receive(ctx, 'project', 'legacy-render-as-source')).b)
    assert.equal(s.project.sources.length, 1)
    assert(s.project.sources[0].length > 0)
    log.imported = {
      hash: s.project.sources[0].id,
      frames: s.project.sources[0].length,
      rate: s.project.sources[0].rate,
    }
    await close()
    await page.goto(url + '?classic&rvc')
    await wait()
    await hist()
    assert.equal(sha(await download(row.getByTitle('下载'))), id)
    mark(
      'same history bytes in Aurora and after reopening Classic, project material archived separately',
    )
  },
  { port: 4867 },
)
writeFileSync(join(folder, 'history-bridge.json'), JSON.stringify(report, null, 2) + '\n')
