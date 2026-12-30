// Exercise production model management and recovery on separate disposable origins.
// The tests use only our AFM or untrained ONNX fixtures. No external requests.
import { runUi, folder, probes } from './ui-harness.mjs'
import { install, receive, scanArchive, sha, signal } from './ui-diagnostics.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
const cases = ['original', 'local']
for (const [n, kind] of cases.entries()) {
  if (process.env.PROFILE && kind !== process.env.PROFILE) continue
  const result = await runUi(
    async (ctx) => {
      const { page, context, by, goto, idle, log, snap, url } = ctx
      page.setDefaultTimeout(15000)
      const at = (k) => page.locator(k)
      const dialog = at('dialog[open]'),
        shelf = at('.desktop-shelf'),
        cat = at('.catalog')
      const btn = (name, root = page) => root.getByRole('button', { name, exact: true })
      const row = (en) =>
        cat.locator('.model-row').filter({ has: page.getByTitle('收藏 ' + en, { exact: true }) })
      const show = async (en) => {
        await row(en).locator('.model-main').click()
        await dialog.waitFor()
      }
      const close = async () => {
        await page.keyboard.press('Escape')
        await dialog.waitFor({ state: 'detached' })
      }
      const step = (s) => {
        ;(log.steps ??= []).push(s)
        console.log(kind, s)
      }
      const answer = async (node, prompt, accept = true) => {
        const request = page.waitForEvent('dialog', { timeout: 7000 })
        const action = node()
        const reply = await request
        assert.equal(reply.type(), 'confirm')
        assert.match(reply.message(), prompt)
        if (accept) await reply.accept()
        else await reply.dismiss()
        await action
      }
      const download = async (fn) => {
        const [event] = await Promise.all([page.waitForEvent('download', { timeout: 35000 }), fn()])
        assert.equal(await event.failure(), null)
        const b = readFileSync(await event.path())
        ;(log.downloads ??= []).push([event.suggestedFilename(), b.length, sha(b)])
        return b
      }
      const project = async (suffix) => {
        await at('.export-top').click()
        const p = scanArchive(
          (await receive(ctx, 'project', 'vault-' + kind + '-' + suffix)).b,
        ).project
        await close()
        return p
      }
      await by('audio-files').setInputFiles(signal(44100, 2.8, 160, '本机校准素材.wav'))
      await at('.stats-strip').waitFor()
      await idle()
      if (kind === 'original') {
        await goto('studio')
        await btn('导入获权声线', shelf).click()
        await at('.surface.models').waitFor()
        assert(await by('model-files').isDisabled())
        const help = at('summary').filter({ hasText: '需要哪些文件' })
        await help.click()
        assert.match(await help.locator('..').innerText(), /Kim_Vocal_2\.onnx/)
        const out = JSON.parse(await download(() => btn('JSON', cat).click()))
        assert.equal(out.entries.length, 61)
        assert.equal(out.schemaVersion, 2)
        assert.equal(new Set(out.entries.map((x) => x.id)).size, 61)
        await row('Arona').getByTitle('收藏 Arona').click()
        await show('Arona')
        assert.equal(await dialog.locator('[data-install]').count(), 0)
        await btn('导入有权使用的文件', dialog).click()
        await dialog.waitFor({ state: 'detached' })
        const target = page.getByLabel('导入目标')
        assert.equal(await target.inputValue(), 'arona')
        await target.selectOption('')
        const enc = at('.import-card label.field').filter({ hasText: '编码器' }).locator('select')
        await enc.selectOption('hubert-v1.onnx')
        assert.equal(await enc.inputValue(), 'hubert-v1.onnx')
        await enc.selectOption('hubert.onnx')
        assert.equal(log.requests.palettes ?? 0, 0)
        step('local file gate, 61-entry JSON, dependency list and import selector')
        await goto('studio')
        const saved = btn('收藏', shelf)
        await saved.click()
        await shelf.locator('[data-voice=arona]').waitFor()
        assert.equal(await shelf.locator('[data-voice]').count(), 1)
        await shelf.locator('.favorite').first().click()
        await shelf.locator('[data-voice=arona]').waitFor({ state: 'hidden' })
        await btn('全部', shelf).click()
        await shelf.getByTitle('导入模型', { exact: true }).click()
        await cat.waitFor()
        await show('Lumen')
        const link = dialog.getByRole('link', { name: '训练与使用说明' })
        const popup = page.waitForEvent('popup')
        await link.click()
        const tab = await popup
        await tab.waitForLoadState('domcontentloaded')
        assert.equal(tab.url(), url + 'licenses/AFM1-NOTES.md')
        assert.match(await tab.locator('body').innerText(), /AFM1/)
        await tab.close()
        const heart = dialog.getByTitle('收藏', { exact: true })
        await heart.click()
        await close()
        await goto('studio')
        await saved.click()
        assert.equal(await shelf.locator('[data-voice]').count(), 1)
        await shelf.locator('[data-voice=aurora-lumen]').waitFor()
        await shelf.locator('[data-install=aurora-lumen]').click()
        await by('approve-download').click()
        await idle()
        await shelf.locator('[data-voice=aurora-lumen][aria-pressed=true]').waitFor()
        await btn('本机', shelf).click()
        assert.equal(await shelf.locator('[data-voice]').count(), 1)
        await btn('全部', shelf).click()
        await shelf.locator('.original').click()
        await shelf.locator('.original[aria-pressed=true]').waitFor()
        step(
          'favorites synchronized with shelf, packaged license, local installation and dry selection',
        )
        await btn('管理模型与许可', shelf).click()
        await btn('返回创作').click()
        await at('.surface.studio').waitFor()
        await goto('models')
        await show('Lumen')
        const backup = await download(() => btn('AFM', dialog).click())
        assert.equal(backup.length, 87072)
        const remove = () => btn('移除', dialog).click()
        await answer(remove, /备份/, false)
        assert(await btn('移除', dialog).isEnabled())
        await answer(remove, /备份/)
        await dialog.waitFor({ state: 'detached' })
        await idle()
        await row('Lumen').locator('[data-install]').waitFor()
        step('back navigation, export, cancel removal, then remove from detail view')
        await context.route('**/palettes/**', (r) =>
          r.request().url().endsWith('.afm')
            ? r.fulfill({ body: Buffer.alloc(6000), status: 200 })
            : r.fallback(),
        )
        await goto('quick')
        await at('[data-tone=aurora-amber]').click()
        await by('approve-download').click()
        await by('repair-manual').waitFor()
        assert.match(await at('.repair-card').last().innerText(), /SHA-256/)
        await by('repair-manual').click()
        await cat.waitFor()
        await by('rights').check()
        await by('model-files').setInputFiles({
          name: 'aurora-lumen.afm',
          mimeType: 'application/octet-stream',
          buffer: backup,
        })
        await row('Lumen').locator('.badge.ok').waitFor({ timeout: 36000 })
        await idle()
        await btn('清理缓存').click()
        const toast = at('button.toast').filter({ hasText: '缓存已清理' })
        await toast.click()
        await toast.waitFor({ state: 'detached' })
        await page.reload()
        await idle()
        await goto('studio')
        const restored = await project('restored')
        log.source = restored.sources[0].id
        assert.equal(restored.sources[0].length, Math.round(44100 * 2.8))
        assert.equal(restored.tracks[0].clips[0].voice, 'aurora-lumen')
        step('bad hash, manual import recovery from prior package, cache cleanup and reopen')
      } else {
        await install(ctx)
        const name = '接口探针 40k'
        const detail = cat.locator('.model-main').filter({ hasText: name })
        const hashes = [
          'probe.onnx',
          'retrieval.bin',
          'hubert.onnx',
          'rmvpe.onnx',
          'Kim_Vocal_2.onnx',
        ].map((k) => sha(readFileSync(join(probes, k))))
        const base = readFileSync(join(probes, 'hubert.onnx'))
        const permits = [
          {
            profile: 'private-base',
            key: 'hubert.onnx',
            sha256: sha(base),
            bytes: base.length,
            source: url + 'test-only/',
            license: 'Self-authored untrained fixture in this disposable test only.',
          },
        ]
        const rights = at('summary').filter({ hasText: '授权来源清单' })
        await rights.click()
        await answer(
          () =>
            by('grants').setInputFiles({
              name: 'fixture.json',
              mimeType: 'application/json',
              buffer: Buffer.from(JSON.stringify(permits)),
            }),
          /test-only/,
        )
        await btn('撤销联网授权').waitFor()
        assert.match(await rights.innerText(), /1/)
        await btn('撤销联网授权').click()
        await btn('撤销联网授权').waitFor({ state: 'hidden' })
        assert.match(await rights.innerText(), /0/)
        await idle()
        step('add then revoke a private fixture source without transferring bytes')
        await by('resource-review').click()
        const select = page.getByLabel('hubert.onnx', { exact: true })
        const previous = await select.inputValue()
        assert(previous.includes(sha(base)))
        await select.selectOption('')
        await idle()
        await page.waitForFunction(
          () => document.querySelector('[aria-label="hubert.onnx"]').value === '',
        )
        await select.selectOption(previous)
        await idle()
        await page.waitForFunction(
          (h) => document.querySelector('[aria-label="hubert.onnx"]').value === h,
          previous,
        )
        // Recreate our own cache without local availability attestations. Only
        // remove records whose bytes match the five synthetic fixtures above.
        const removed = await page.evaluate(
          async (hashes) =>
            new Promise((resolve, reject) => {
              const open = indexedDB.open('vela-aurora-rights-v3')
              open.onsuccess = () => {
                const db = open.result,
                  t = db.transaction('local', 'readwrite'),
                  s = t.objectStore('local')
                const keys = s.getAllKeys()
                let n = 0
                keys.onsuccess = () => {
                  for (const k of keys.result) {
                    if (hashes.includes(String(k).split('@').at(-1))) {
                      s.delete(k)
                      n++
                    }
                  }
                }
                t.oncomplete = () => {
                  db.close()
                  resolve(n)
                }
                t.onerror = () => reject(t.error)
              }
              open.onerror = () => reject(open.error)
            }),
          hashes,
        )
        log.missingFixtureAttestations = removed
        assert.equal(removed, 5)
        await page.reload()
        await idle()
        await goto('models')
        await detail.click()
        await answer(() => btn('确认本机授权', dialog).click(), /本地使用权/, false)
        assert(await btn('确认本机授权', dialog).isVisible())
        await answer(() => btn('确认本机授权', dialog).click(), /本地使用权/)
        await dialog.waitFor({ state: 'detached' })
        await by('resource-review').click()
        const confirm = btn('确认授权')
        for (let n = 3; n > 0; n--) {
          await page.waitForFunction(
            (n) =>
              Array.from(document.querySelectorAll('.resource-item button')).filter(
                (b) => b.textContent === '确认授权',
              ).length === n,
            n,
          )
          await answer(() => confirm.first().click(), /本机使用/)
          await idle()
        }
        await confirm.first().waitFor({ state: 'hidden' })
        step('switch base profile, verify missing-rights gate, re-attest five local fixture files')
        await detail.click()
        await btn('应用到当前片段', dialog).waitFor()
        const bytes = await download(() => answer(() => btn('模型包', dialog).click(), /权重/))
        const files = Object.values(unzipSync(bytes)).map(sha)
        assert(hashes.slice(0, 2).every((h) => files.includes(h)))
        await btn('应用到当前片段', dialog).click()
        await dialog.waitFor({ state: 'detached' })
        await goto('studio')
        const original = await project('linked')
        const selected = original.tracks[0].clips[0].voice
        assert(selected && !/aurora-/.test(selected))
        log.privateSelection = selected
        await goto('models')
        await detail.click()
        await answer(() => btn('移除', dialog).click(), /备份/)
        await detail.waitFor({ state: 'hidden' })
        await idle()
        await by('rights').check()
        await by('model-files').setInputFiles({
          name: 'private.zip',
          mimeType: 'application/zip',
          buffer: bytes,
        })
        await detail.waitFor({ timeout: 30000 })
        await idle()
        await snap('local-restored')
        await goto('studio')
        const reopened = await project('linked-again')
        assert.equal(reopened.sources[0].id, original.sources[0].id)
        assert.equal(reopened.tracks[0].clips[0].voice, selected)
        step(
          'private package bytes match both hashes and link persists through removal and restoration',
        )
      }
    },
    { port: 4870 + n },
  )
  writeFileSync(join(folder, 'inventory-' + kind + '.json'), JSON.stringify(result, null, 2) + '\n')
}
