import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { runUi, folder } from './ui-harness.mjs'
import { signal, sha, receive, scanArchive } from './ui-diagnostics.mjs'
const facts = JSON.parse(readFileSync('src/facts.json'))
const catalog = JSON.parse(readFileSync('src/engine/palette/catalog.json'))
const mobile = process.env.ONLY === 'mobile',
  prefix = 'catalog-' + (mobile ? 'touch' : 'desk')
const result = await runUi(
  async (ctx) => {
    const { page, context, by, log, idle, goto, snap, overflow } = ctx
    const cat = page.locator('.catalog')
    const dialog = page.locator('dialog')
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
    const count = async (n) => {
      await page.waitForFunction(
        (n) => document.querySelectorAll('.catalog .model-main').length === n,
        n,
        { timeout: 6000 },
      )
      assert.equal(await cat.locator('.model-main').count(), n)
    }
    const mode = async (name, n) => {
      await cat.locator('.filter-row').getByRole('button', { name, exact: true }).click()
      await count(n)
    }
    const choice = (key, label) => cat.locator('[data-filter=' + key + ']').selectOption({ label })
    const err = page.locator('.repair-card').last()
    const confirm = async (btn, accept = true) => {
      const request = page.waitForEvent('dialog', { timeout: 5000 })
      const acted = btn.click()
      const reply = await request
      log.prompts ??= []
      log.prompts.push({ text: reply.message(), accept })
      if (accept) await reply.accept()
      else await reply.dismiss()
      await acted
    }
    page.setDefaultTimeout(13000)
    await by('audio-files').setInputFiles(signal(44100, 1.8, 233, '关联工程.wav'))
    await page.locator('.stats-strip').waitFor()
    await idle()
    await goto('models')
    await count(63)
    await overflow('models')
    await mode('等待导入', 61)
    await mode('曾缺分块', 3)
    log.historicalGaps = await cat.locator('.model-main b').allTextContents()
    await mode('历史技术实测', 4)
    await mode('可安装', 2)
    await mode('本机试算通过', 0)
    await mode('已缓存', 0)
    await mode('已安装', 0)
    await mode('全部', 63)
    const audits = (log.audits = [])
    const sample = mobile
      ? facts.filter((f) => ['miyako', 'mutsuki', 'rio', 'arona'].includes(f[0]))
      : facts
    for (const [id, zh, en, group, rate, , encoder, , , pin] of sample) {
      await show(en)
      const status = await dialog.locator('.status-note').innerText()
      assert.match(status, /未确认权重/)
      const hashes = await dialog.locator('.digest').allTextContents()
      assert.equal(hashes[0], pin)
      const buttons = await dialog.locator('[data-install]').count()
      assert.equal(buttons, 0)
      assert(await dialog.getByText('导入有权使用的文件', { exact: true }).isVisible())
      audits.push({ id, zh, en, group, rate, encoder, hashes, status, buttons })
      if (id === 'arona') {
        await dialog.getByText('个人分类标签', { exact: true }).click()
        await dialog.getByLabel('语种标签').fill('本机 A')
        await dialog.getByLabel('风格标签').fill('分组 B')
        await by('save-tags').click()
        await dialog.getByText('标签已保存在本机').waitFor()
        await dialog.getByTitle('收藏', { exact: true }).click()
        await snap(prefix + '-01-pending')
      }
      await close()
    }
    assert.equal(log.requests.palettes ?? 0, 0)
    console.log('audited', audits.length)
    await mode('已收藏', 1)
    await mode('全部', 63)
    await by('filters').click()
    await choice('rights', '待授权')
    await count(61)
    await choice('language', '本机 A')
    await choice('style', '分组 B')
    await choice('runtime', 'WASM / WebGPU*')
    await choice('rate', '40 kHz')
    await count(1)
    assert(await row('Arona').isVisible())
    await by('reset-filters').click()
    await choice('rights', '项目原创')
    await choice('runtime', 'CPU · AFM1')
    await choice('language', '不限语种')
    await choice('rate', '48 kHz')
    await choice('style', '明亮')
    await count(1)
    await snap(prefix + '-02-filters')
    await by('reset-filters').click()
    await by('filters').click()
    const input = cat.locator('.search input')
    await input.fill('arona')
    await count(1)
    await input.fill('')
    await cat.getByLabel('分组', { exact: true }).selectOption('Aurora')
    await count(2)
    await cat.getByLabel('分组', { exact: true }).selectOption('')
    await show('Lumen')
    await dialog.locator('[data-install=aurora-lumen]').click()
    await by('approve-download').click()
    await idle()
    await page
      .locator('[data-tone=aurora-lumen][aria-pressed=true]')
      .or(page.locator('dialog .original-model').filter({ hasText: '38,400' }))
      .or(row('Lumen').locator('.badge.ok'))
      .first()
      .waitFor()
    if (await dialog.count()) await close()
    if (!(await cat.count())) await goto('models')
    await mode('已安装', 1)
    await mode('本机试算通过', 1)
    await show('Lumen')
    await dialog.getByText('已通过 · 38,400 帧').waitFor()
    const download = page.waitForEvent('download')
    await dialog.getByRole('button', { name: 'AFM', exact: true }).click()
    const received = await download
    const afm = readFileSync(await received.path())
    log.afm = { sha256: sha(afm), bytes: afm.length }
    assert.equal(log.afm.sha256, catalog['aurora-lumen'].hash)
    assert.equal(afm.length, 87072)
    await idle()
    await dialog.getByRole('button', { name: '使用这个音色' }).click()
    await page.locator('[data-tone=aurora-lumen][aria-pressed=true]').waitFor()
    await by('quick-render').click()
    await by('delivery').waitFor({ timeout: 30000 })
    await idle()
    await goto('models')
    await by('resource-review').click()
    const item = page.locator('.resource-item').filter({ hasText: 'aurora-lumen.afm' })
    await item.locator('.resource-impact').filter({ hasText: '关联工程' }).waitFor()
    log.affected = await item.innerText()
    await item.scrollIntoViewIfNeeded()
    await snap(prefix + '-03-resource')
    await confirm(item.locator('.danger'), false)
    assert(await item.isVisible())
    await confirm(item.locator('.danger'))
    assert.match(log.prompts.at(-1).text, /关联工程/)
    await item.waitFor({ state: 'detached' })
    await idle()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    const before = log.requests.palettes
    assert(await by('model-files').isDisabled())
    const choose = async (data) => {
      await by('rights').check()
      await by('model-files').setInputFiles({
        name: '合法自有备份.afm',
        mimeType: 'application/octet-stream',
        buffer: data,
      })
    }
    const bad = Buffer.from(afm)
    bad[381] ^= 2
    await choose(bad)
    await err.waitFor()
    log.tamper = await err.innerText()
    assert.match(log.tamper, /校验|SHA-256/)
    await by('dismiss-notice').click()
    await choose(afm)
    await row('Lumen').locator('.badge.ok').waitFor()
    await idle()
    assert.equal(log.requests.palettes, before)
    await page.reload()
    await idle()
    await goto('models')
    await mode('已收藏', 1)
    assert(await row('Arona').isVisible())
    await mode('全部', 63)
    await by('filters').click()
    await choice('language', '本机 A')
    await count(1)
    await by('reset-filters').click()
    await mode('已安装', 1)
    await show('Lumen')
    await dialog.getByText('已通过 · 38,400 帧').waitFor()
    await close()
    await goto('quick')
    await by('delivery').click()
    const data = await receive(ctx, 'project', prefix)
    const saved = scanArchive(data.b)
    assert.equal(saved.bounce.master.length, 86400)
    log.retained = saved.bounce.master.id
    console.log(
      'AFM backup, affected projects, tamper rejection, offline restore, archive OK',
      log.afm,
    )
  },
  { port: mobile ? 4834 : 4833, mobile, camera: false },
)
writeFileSync(folder + '/' + prefix + '.json', JSON.stringify(result, null, 2) + '\n')
