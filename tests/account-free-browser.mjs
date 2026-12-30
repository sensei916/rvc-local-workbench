// Navigation and project ownership on an isolated origin with no user files.
import { runUi, folder } from './ui-harness.mjs'
import { scanArchive, sha } from './ui-diagnostics.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const result = await runUi(
  async ({ page, log, context, by, goto, idle, url, overflow, snap }) => {
    const dialog = page.locator('dialog[open]')
    const button = (name, root = page) => root.getByRole('button', { name, exact: true })
    const close = async () => {
      await dialog.locator('.dialog-head button').click()
      await dialog.waitFor({ state: 'detached' })
    }
    const settings = async () => {
      await by('settings').click()
      await by('lang').waitFor()
    }
    const pageOf = (name) => page.locator('.surface.' + name)
    const shown = async (name) => {
      await pageOf(name).waitFor()
      await idle()
    }
    const home = async () => {
      await page.locator('button.brand').click()
      await shown('quick')
    }
    const title = page.locator('.title-btn')
    const titleIs = async (part) => {
      await title.filter({ hasText: part }).waitFor()
    }
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    log.release = await page.evaluate(
      async () => (await (await fetch('offline-assets.json')).json()).release,
    )
    await page.locator('.local-badge').click()
    await by('lang').waitFor()
    for (const name of ['仅用本机文件', '深色外观']) {
      const toggle = dialog.getByRole('switch', { name })
      const origin = await toggle.getAttribute('aria-checked')
      await toggle.click()
      assert.notEqual(await toggle.getAttribute('aria-checked'), origin)
      await toggle.click()
      assert.equal(await toggle.getAttribute('aria-checked'), origin)
    }
    await by('lang').click()
    await dialog.getByText('Studio settings').waitFor()
    await overflow('English dialog')
    await by('lang').click()
    await dialog.getByText('工作台设置').waitFor()
    await context.setOffline(true)
    const requested = context.waitForEvent('page')
    await dialog.getByText('许可声明', { exact: true }).click()
    const license = await requested
    await license.locator('h1').filter({ hasText: '软件许可' }).waitFor()
    assert.equal(new URL(license.url()).pathname, new URL('./licenses/', url).pathname)
    log.links = await license.locator('li a').evaluateAll(async (items) =>
      Promise.all(
        items.map(async (item) => {
          const url = new URL(item.href)
          if (url.origin !== location.origin) throw Error('Expected local source')
          const response = await fetch(url)
          return {
            file: url.pathname.split('/').pop(),
            status: response.status,
            bytes: (await response.arrayBuffer()).byteLength,
          }
        }),
      ),
    )
    assert(log.links.length >= 11 && log.links.every((it) => it.status === 200 && it.bytes > 300))
    await license.close()
    await context.setOffline(false)
    await button('快速帮助', dialog).click()
    await dialog.getByText('开始创作', { exact: true }).waitFor()
    await close()
    await settings()
    await button('旧版生成历史', dialog).click()
    await dialog.getByText(/还没有旧版历史/).waitFor()
    await close()
    await settings()
    await button('模型、授权和空间', dialog).click()
    await shown('models')
    await home()
    await page.locator('.first-card').click()
    await shown('projects')
    await button('新建').click()
    await shown('quick')
    await button('打开工程').click()
    await shown('projects')
    await home()
    await button('全部').click()
    await shown('projects')
    await home()
    for (const [idx, screen] of ['studio', 'duet', 'speech'].entries()) {
      await page.locator('.guide-item').nth(idx).click()
      await shown(screen)
      await home()
    }
    await by('signal').click()
    await page.locator('.stats-strip').waitFor()
    await idle()
    await button('进入专业 Studio').click()
    await shown('studio')
    const name = '本地回归 · 版本管理'
    const rename = async (value) => {
      await title.click()
      await dialog.getByLabel('工程名').fill(value)
      await button('保存名称', dialog).click()
      await titleIs(value)
      await idle()
    }
    const panel = page.locator('.desktop-inspector')
    const start = panel.getByLabel('开始位置 · 秒')
    await panel.getByTestId('inspector-clip').click()
    await start.fill('600')
    await start.blur()
    await panel.getByTestId('inspector-master').click()
    const rate = panel.getByLabel('母带采样率')
    const originalRate = await rate.inputValue()
    await rate.selectOption('192000')
    const budget = panel.getByTestId('mix-space')
    await budget.filter({ hasText: '9600 万帧' }).waitFor()
    await by('render').click()
    await page.locator('.repair-card').filter({ hasText: '9600 万帧' }).waitFor()
    log.frameCeiling = await page.locator('.repair-card').innerText()
    assert.doesNotMatch(log.frameCeiling, /内存不足/)
    assert.equal(await rate.inputValue(), '192000')
    await snap('projects-limit')
    await by('dismiss-notice').click()
    await rate.selectOption('48000')
    await budget.filter({ hasText: /MiB|GiB/ }).waitFor()
    log.guidance = await budget.innerText()
    await rate.selectOption(originalRate)
    await panel.getByTestId('inspector-clip').click()
    await start.fill('0')
    await start.blur()
    await rename(name)
    await page.locator('.project-strip [title="保存恢复点"]').click()
    await idle()
    await goto('projects')
    await button('恢复为副本').first().waitFor()
    await page.locator('.surface.projects [title="保存恢复点"]').click()
    await idle()
    await button('恢复为副本').nth(1).waitFor()
    await button('恢复为副本').first().click()
    await titleIs('副本')
    await rename('已恢复的检查点')
    await title.click()
    await button('另存为副本', dialog).click()
    await titleIs('已恢复的检查点 · 副本')
    await idle()
    await goto('projects')
    const manage = page.locator('details').filter({ hasText: '管理与归档' })
    await manage.locator('summary').click()
    const original = manage.locator('.row').filter({ hasText: name })
    const request = page.waitForEvent('download')
    await original.locator('[title="备份"]').click()
    const d = await request,
      bytes = readFileSync(await d.path())
    const before = scanArchive(bytes)
    assert.equal(before.project.title, name)
    assert.equal(before.project.tracks.length, 1)
    log.backup = {
      id: before.project.id,
      bytes: bytes.length,
      sha256: sha(bytes),
      sources: before.project.sources.map((x) => x.id),
    }
    await idle()
    await original.locator('[title="归档"]').click()
    await button('取回', original).waitFor()
    await idle()
    await snap('projects-archived')
    await button('取回', original).click()
    await original.locator('[title="备份"]').waitFor()
    await idle()
    const chooser = page.waitForEvent('filechooser')
    await button('打开工程 ZIP').click()
    await (
      await chooser
    ).setFiles({ name: 'backup.zip', mimeType: 'application/zip', buffer: bytes })
    await shown('studio')
    await titleIs(name)
    await page.locator('.clip').waitFor()
    await idle()
    await page.reload()
    await idle()
    await goto('studio')
    await titleIs(name)
    assert.equal(await page.locator('.clip').count(), 1)
    log.reopened = await title.innerText()
    await title.click()
    await button('新建工程', dialog).click()
    await shown('quick')
    await by('signal').waitFor()
    await settings()
    await dialog.getByText('经典工作台', { exact: true }).click()
    await page.waitForURL('**/?classic&rvc')
    await page.locator('.voice').first().waitFor()
    log.classic = await page.locator('.voice').count()
    assert(log.classic >= 1)
    await page.goBack()
    await idle()
    log.returned = true
  },
  { port: 4854 },
)
writeFileSync(join(folder, 'projects-check.json'), JSON.stringify(result, null, 2) + '\n')
console.log(
  'OK',
  result.links.length,
  'offline notices, archive, return, backup, copy, fresh, classic',
  result.classic,
)
