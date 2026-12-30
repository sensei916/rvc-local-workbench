import { runUi, folder } from './ui-harness.mjs'
import { signal, install, receive, scanArchive, sha } from './ui-diagnostics.mjs'
import { pair } from './paired-host.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const host = await pair(4788)
const original = 'vela-resonance-projects',
  current = 'vela-aurora-projects-v3'
async function get(page, name, table, keys = false) {
  return page.evaluate(
    ({ name, table, keys }) =>
      new Promise((ok, fail) => {
        const q = indexedDB.open(name)
        q.onerror = () => fail(q.error)
        q.onsuccess = () => {
          const db = q.result
          const request = db.transaction(table).objectStore(table)[keys ? 'getAllKeys' : 'getAll']()
          request.onsuccess = () => {
            ok(request.result)
            db.close()
          }
          request.onerror = () => fail(request.error)
        }
      }),
    { name, table, keys },
  )
}
const stringify = (rows) => sha(Buffer.from(JSON.stringify(rows)))
async function oldSnapshot(page) {
  return Object.fromEntries(
    await Promise.all(
      [
        [original, 'projects'],
        [original, 'checkpoints'],
        [original, 'index'],
        [original, 'preferences'],
        ['vela-studio-preview-models', 'details'],
        ['vela-studio-preview-models', 'custom'],
        ['vela-studio-preview-library', 'collections'],
        ['vela-studio-preview-library', 'renders'],
        ['vela-resonance-rights', 'local'],
      ].map(async ([name, table]) => {
        const res = await get(page, name, table)
        return [table, { count: res.length, digest: stringify(res) }]
      }),
    ),
  )
}
try {
  const result = await runUi(
    async (ctx) => {
      const { page, by, context, goto, idle, log, snap } = ctx
      log.releases = host.releases
      page.setDefaultTimeout(35000)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await install(ctx, 40000, true)
      await goto('quick')
      await by('audio-files').setInputFiles(signal(40000, 2.35, 217, '旧版素材.wav'))
      await page.locator('.stats-strip').waitFor()
      await idle()
      await by('quick-render').click()
      await by('delivery').waitFor({ timeout: 90000 })
      await idle()
      await by('delivery').click()
      const originalZip = await receive(ctx, 'project', 'resonance')
      const legacy = scanArchive(originalZip.b)
      assert.equal(legacy.project.version, 2)
      await page.keyboard.press('Escape')
      await goto('studio')
      await page.getByTitle('保存恢复点', { exact: true }).click()
      await idle()
      await page
        .locator('.desktop-shelf .shelf-row')
        .filter({ hasText: '接口探针' })
        .locator('.favorite')
        .click()
      await by('theme').click()
      await page.locator('html.dark').waitFor()
      await snap('migrate-01-v2')
      const before = (log.oldBefore = await oldSnapshot(page))
      assert(before.projects.count >= 1 && before.index.count >= 1 && before.checkpoints.count >= 1)
      assert(before.details.count >= 4 && before.custom.count === 1 && before.collections.count > 0)
      const legacyId = legacy.project.id
      console.log('2.0 original', legacyId, before)
      await page.goto(host.base + 'studio-3/?view=studio#test')
      await idle()
      await page.locator('html.dark').waitFor()
      await page.locator('.surface.studio').waitFor()
      await goto('quick')
      await page.locator('.stats-strip').waitFor()
      await page.waitForFunction(() =>
        navigator.serviceWorker.controller?.scriptURL.includes('studio-3'),
      )
      await snap('migrate-02-v3')
      const [initial] = await get(page, current, 'projects')
      assert.notEqual(initial.project.id, legacyId)
      assert.equal(initial.project.version, 3)
      assert.equal(initial.project.migratedFrom, legacyId)
      assert.deepEqual(initial.project.tracks, legacy.project.tracks)
      assert.deepEqual(initial.project.sources, legacy.project.sources)
      assert.equal(initial.bounce.master.id, legacy.bounce.master.id)
      assert.deepEqual(
        (await get(page, current, 'index', true)).sort(),
        (await get(page, original, 'index', true)).sort(),
      )
      const marks = await get(page, current, 'checkpoints')
      assert.equal(marks.length, before.checkpoints.count)
      for (const [db, t] of [
        ['models', 'details'],
        ['models', 'custom'],
        ['library', 'collections'],
        ['library', 'renders'],
        ['rights', 'local'],
      ])
        assert.equal(
          stringify(await get(page, 'vela-aurora-' + db + '-v3', t)),
          before[t].digest,
          t,
        )
      log.migrated = {
        sourceId: legacyId,
        copyId: initial.project.id,
        render: initial.bounce.master.id,
        snapshots: marks.length,
      }
      console.log('3.0 copy', log.migrated)
      await page.reload()
      await idle()
      assert.equal((await get(page, current, 'projects')).length, 1)
      await goto('studio')
      await page
        .locator('.desktop-shelf .shelf-row')
        .filter({ hasText: '接口探针' })
        .locator('[aria-pressed=true]')
        .first()
        .waitFor()
      await by('open-delivery').click()
      const file = await receive(ctx, 'project', 'migrated')
      const saved = scanArchive(file.b)
      assert.equal(saved.bounce.master.id, initial.bounce.master.id)
      await page.keyboard.press('Escape')
      await by('zip-file').setInputFiles({
        name: '截断.zip',
        mimeType: 'application/zip',
        buffer: file.b.subarray(0, 125),
      })
      await page.locator('.toast.error').waitFor()
      await idle()
      await snap('migrate-03-damaged')
      assert.deepEqual((await get(page, current, 'projects'))[0].project, initial.project)
      await by('zip-file').setInputFiles(originalZip.path)
      await page.waitForFunction(
        (id) =>
          new Promise((ok) => {
            const r = indexedDB.open(id)
            r.onsuccess = () => {
              const db = r.result,
                q = db.transaction('projects').objectStore('projects').count()
              q.onsuccess = () => {
                ok(q.result === 2)
                db.close()
              }
            }
          }),
        current,
      )
      await idle()
      const now = await get(page, current, 'projects')
      const imported = now.find((x) => x.project.id !== initial.project.id)
      assert.equal(imported.project.version, 3)
      assert.equal(imported.bounce.master.id, legacy.bounce.master.id)
      log.v2ZipAsCopy = imported.project.id
      console.log('2.0 ZIP imported', log.v2ZipAsCopy)
      const other = await context.newPage()
      const errors = []
      other.on('pageerror', (e) => errors.push(String(e)))
      await other.goto(host.base + 'studio-3/')
      await other.locator('.stats-strip').waitFor({ timeout: 30000 })
      await other.locator('.resonance[data-inferring=false]').waitFor()
      await other.locator('[data-page-link=studio]').click()
      await other.locator('.saved').filter({ hasText: '已自动保存' }).waitFor({ timeout: 25000 })
      const next = await get(page, current, 'projects')
      assert.equal(next.length, 3)
      assert.equal(new Set(next.map((x) => x.project.id)).size, 3)
      const independent = next.find((x) => !now.some((y) => y.project.id === x.project.id))
      assert(independent.project.title.endsWith('副本'))
      log.otherTabProjectId = independent.project.id
      assert.deepEqual(errors, [])
      await other.close()
      const after = (log.oldAfter = await oldSnapshot(page))
      assert.deepEqual(before, after)
      const scopes = (log.workers = await page.evaluate(async () =>
        (await navigator.serviceWorker.getRegistrations())
          .map((r) => new URL(r.scope).pathname)
          .sort(),
      ))
      assert.equal(scopes.length, 2)
      await context.setOffline(true)
      await page.goto(host.base + 'studio-next/')
      await idle()
      await page.locator('.stats-strip').waitFor()
      assert.deepEqual(await oldSnapshot(page), before)
      await page.goto(host.base + 'studio-3/?view=studio#test')
      await idle()
      await page.locator('.surface.studio').waitFor()
      log.coexistsOffline = true
    },
    { port: 4788, externalUrl: host.base },
  )
  writeFileSync(folder + '/migration.json', JSON.stringify(result, null, 2) + '\n')
  console.log('Migration and coexistence OK')
} finally {
  host.close()
}
