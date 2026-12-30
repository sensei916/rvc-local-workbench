// Explicit, local-only permissions over five untrained test graphs. Checks
// both the legacy bulk download path and the opt-in classic mixer.
import { runUi, folder, probes } from './ui-harness.mjs'
import { install, signal, sha } from './ui-diagnostics.mjs'
import { writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
for (const [n, mode] of ['base', 'mixer'].entries()) {
  if (process.env.CASE && process.env.CASE !== mode) continue
  const result = await runUi(
    async (ctx) => {
      const { page, context, url, log, by, goto, idle, snap } = ctx
      page.setDefaultTimeout(11500)
      const warm = mode === 'base'
      const keys = [
        'rmvpe.onnx',
        'hubert.onnx',
        'hubert-base-japanese.onnx',
        'Kim_Vocal_2.onnx',
        'hubert-v1.onnx',
      ]
      const root = url + 'private-fixture/',
        files = new Map(),
        manifest = {},
        permits = []
      const transfers = (log.transfers = [])
      const step = (s) => {
        console.log(s)
        ;(log.steps ??= []).push(s)
      }
      for (const key of keys) {
        const file = readFileSync(join(probes, key)),
          hash = sha(file),
          path = 'models/' + hash + '.bin'
        files.set(path, file)
        manifest[key] = {
          chunks: [path],
          totalSize: file.length,
          sha256: hash,
          chunkSha256: [hash],
        }
        permits.push({
          profile: 'private-base',
          key,
          sha256: hash,
          bytes: file.length,
          source: root,
          license: 'Original test fixtures only. No trained parameters or voice samples.',
        })
      }
      assert.equal(files.size, 5)
      let allowed = false,
        broken = false,
        stall = false
      await context.route(root + '**', async (r) => {
        const req = r.request(),
          method = req.method(),
          key = req.url().slice(root.length)
        transfers.push({ method, key, approved: allowed, unavailable: broken, stalled: stall })
        if (stall) await page.waitForTimeout(1550)
        if (broken) return r.fulfill({ status: 404, body: '' })
        if (key === 'models/manifest.json' && method === 'GET') return r.fulfill({ json: manifest })
        const b = files.get(key)
        if (!b || !['GET', 'HEAD'].includes(method) || (method === 'GET' && !allowed))
          return r.abort()
        return r.fulfill({
          headers: {
            'content-type': 'application/octet-stream',
            'content-length': String(b.length),
          },
          body: method === 'HEAD' ? Buffer.alloc(0) : b,
        })
      })
      const el = (s) => page.locator(s),
        dlg = el('dialog[open]'),
        btn = (name, host = page) => host.getByRole('button', { name, exact: true })
      const close = async () => {
        await dlg.locator('[data-sheet-close]').click()
        await dlg.waitFor({ state: 'detached' })
      }
      const button = (name) => btn(name, dlg)
      const ready = () => el('.app[data-inferring=false]').waitFor({ timeout: 90000 })
      const models = async () => {
        await el('.topicon[title="引擎与模型"]').click()
        await dlg.getByLabel('模型镜像').waitFor()
      }
      const approved = el('[data-model-approve]')
      const bodies = () => transfers.filter((x) => x.key.endsWith('.bin') && x.method === 'GET')
      if (!warm) await install(ctx, 40000, false)
      await goto('models')
      await el('summary').filter({ hasText: '授权来源清单' }).click()
      page.once('dialog', async (d) => {
        assert.equal(d.type(), 'confirm')
        assert(d.message().includes(root))
        await d.accept()
      })
      await by('grants').setInputFiles({
        name: 'fixture.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(permits)),
      })
      await el('summary').filter({ hasText: '授权来源清单 · 5' }).waitFor()
      await idle()
      await page.goto(url + '?classic&rvc')
      await el('.voice').first().waitFor()
      await ready()
      if (warm) {
        await el('.library .filter').click()
        await dlg.getByPlaceholder('输入合集名称').fill('临时确认用例')
        await dlg.locator('.checks input').first().check()
        await dlg.locator('button').filter({ hasText: '保存合集' }).click()
        await ready()
        const sample = dlg.locator('.chip').filter({ hasText: '临时确认用例' })
        await sample.click()
        await button('删除').click()
        await button('取消').waitFor()
        await page.keyboard.press('Escape')
        await dlg.locator('.confirmBox').waitFor({ state: 'detached' })
        assert(await sample.isVisible())
        await close()
        step('Escape dismisses only the delete question, collection and dialog remain')
      }
      await models()
      const switcher = (name) => dlg.getByRole('radio', { name, exact: true }).click()
      await switcher('演示模式')
      await switcher('本地 RVC')
      await dlg.getByLabel('模型镜像').fill(root)
      await button('应用').click()
      await ready()
      if (!(await dlg.count())) await models()
      assert.equal(transfers.length, 0)
      if (warm) {
        const load = button('下载基础模型')
        const consent = async () => {
          await load.click()
          await approved.waitFor({ timeout: 16000 }).catch(async (err) => {
            console.log(
              'consent unavailable',
              await el('.modelIssue').allTextContents(),
              await el('.notice').allTextContents(),
              transfers,
            )
            throw err
          })
          const label = await dlg.locator('.modelConsent').innerText()
          log.confirmedBytes = permits.reduce((n, p) => n + p.bytes, 0)
          assert(
            label.includes(log.confirmedBytes + ' B'),
            'Wrong consent size for ' + log.confirmedBytes + ' bytes in ' + label,
          )
          assert(
            label.includes(root) && label.includes('5') && label.includes('Original test fixtures'),
          )
          assert.equal(bodies().length, 0)
        }
        await consent()
        await el('[data-model-cancel]').click()
        await ready()
        assert.equal(bodies().length, 0)
        step('preload cancellation has no payload GET')
        if (!(await load.isVisible())) await models()
        await consent()
        await snap('classic-dependencies')
        allowed = true
        await approved.click()
        await ready()
        if (!(await load.isVisible())) await models()
        const names = async () => dlg.locator('.pair span').allTextContents()
        await dlg.locator('.pair span').filter({ hasText: 'rmvpe.onnx' }).waitFor()
        assert.equal(bodies().length, 5)
        assert(bodies().every((x) => x.approved))
        for (const k of keys) assert((await names()).some((f) => f.endsWith(k)))
        const transferred = transfers.length
        await load.click()
        await ready()
        assert.equal(transfers.length, transferred)
        if (!(await load.isVisible())) await models()
        await dlg.getByRole('slider').press('End')
        await dlg
          .locator('.pair span')
          .filter({ hasText: 'rmvpe.onnx' })
          .waitFor({ state: 'hidden' })
        await close()
        await models()
        assert.equal((await names()).filter((s) => s.endsWith('.onnx')).length, 0)
        step('five approved probes, cache reuse, clear only disposable test resources')
      } else {
        await page.mouse.click(2, 4)
        await dlg.waitFor({ state: 'detached' })
        await el('.voice').filter({ hasText: '接口探针 40k' }).locator('.portrait').click()
        const pick = page.waitForEvent('filechooser')
        await el('.drop').click()
        await (await pick).setFiles(signal(40000, 2.4, 206, '合成混音测试.wav'))
        await el('.doctor').waitFor()
        await ready()
        const advanced = async () => {
          await btn('进阶调音').click()
          await dlg.getByRole('radio', { name: '翻唱', exact: true }).waitFor()
        }
        await advanced()
        await switcher('翻唱')
        await close()
        if ((await el('.convert').innerText()).includes('试听')) await el('.runRow .toggle').click()
        const run = el('.convert')
        broken = true
        await run.click()
        const issue = el('.modelIssue')
        await issue.waitFor({ timeout: 35000 })
        log.failedPreflight = await issue.innerText()
        assert.match(log.failedPreflight, /HTTP 404/)
        assert.match(log.failedPreflight, /manifest\.json/)
        assert.equal(bodies().length, 0)
        await btn('导入已授权模型', issue).click()
        await dlg.getByLabel('导入目标').waitFor()
        await close()
        broken = false
        await btn('重试检查', issue).click()
        await approved.waitFor({ timeout: 26000 })
        await el('[data-model-cancel]').click()
        await ready()
        assert.equal(bodies().length, 0)
        step('unavailable source, open import, retry, cancel with no body transfers')
        stall = true
        await run.click()
        await btn('取消', el('.task')).click()
        await ready()
        stall = false
        assert.equal(bodies().length, 0)
        await run.click()
        await approved.waitFor({ timeout: 36000 })
        allowed = true
        await approved.click()
        await el('.export:enabled').waitFor({ timeout: 135000 })
        await ready()
        assert(bodies().every((x) => x.approved))
        assert.equal(bodies().length, 3)
        await btn('伴奏', el('.tracks')).click()
        assert.equal(await btn('伴奏', el('.tracks')).getAttribute('aria-pressed'), 'true')
        await advanced()
        const gain = (n) => dlg.getByLabel(n, { exact: true })
        await gain('人声').fill('-7')
        await gain('伴奏').fill('3')
        const mute = (n) => dlg.getByRole('switch', { name: n })
        for (const name of ['人声静音', '伴奏静音']) {
          await mute(name).click()
          assert.equal(await mute(name).getAttribute('aria-checked'), 'true')
          await mute(name).click()
        }
        await button('监听混音').click()
        await button('停止').click()
        await button('重置').click()
        assert.equal(await gain('人声').inputValue(), '0')
        assert.equal(await gain('伴奏').inputValue(), '0')
        await gain('人声').fill('-3')
        await close()
        assert(await el('.export').isDisabled())
        await btn('请先应用混音').click()
        await button('应用并限幅').click()
        await ready()
        await close()
        await el('.export:enabled').waitFor()
        await el('.topicon[title="本地历史"]').click()
        await dlg.locator('.historyRow').first().waitFor()
        await dlg.getByRole('slider').press('End')
        await dlg.locator('.historyRow').first().waitFor({ state: 'hidden' })
        await close()
        await el('.topicon[title="本地历史"]').click()
        assert.equal(await dlg.locator('.historyRow').count(), 0)
        step(
          'classic mix with self-made graph, backing selection, monitoring, rendered limit and isolated history removal',
        )
      }
    },
    { port: 4873 + n },
  )
  writeFileSync(join(folder, 'classic-' + mode + '.json'), JSON.stringify(result, null, 2) + '\n')
}
