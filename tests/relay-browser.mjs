// Private browser contexts only. Both HTTPS endpoints and their temporary
// certificate exist for this test process only. No remote model or user data.
import { createServer } from 'node:https'
import { loopbackTls } from './loopback-tls.mjs'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { runUi, probes, folder } from './ui-harness.mjs'
import { install, sha, signal, receive, scanArchive } from './ui-diagnostics.mjs'

const mobile = process.env.ONLY === 'mobile'
const film = process.env.FILM === '1'
const mark = 'relay-' + (mobile ? 'touch' : 'desk')
const port = mobile ? 4824 : 4823
const origin = 'http://127.0.0.1:' + port
const tls = loopbackTls()
const events = [],
  servers = [],
  urls = []
let approved = false
const payload = new Map(),
  manifest = {},
  permits = []
for (const name of ['hubert.onnx', 'rmvpe.onnx']) {
  const b = readFileSync(join(probes, name))
  const path = 'models/' + name.split('.')[0] + '.bin'
  payload.set(path, b)
  manifest[name] = { chunks: [path], totalSize: b.length, sha256: sha(b), chunkSha256: [sha(b)] }
}
function endpoint(id) {
  const server = createServer(tls, (req, res) => {
    const path = req.url.slice('/fixture/'.length),
      method = req.method
    const ev = {
      id,
      path,
      method,
      approved,
      range: req.headers.range,
      conditional: req.headers['if-range'],
      origin: req.headers.origin,
      confidential: Boolean(req.headers.cookie || req.headers.authorization || req.headers.referer),
    }
    events.push(ev)
    const send = (status, body, headers = {}) => {
      ev.code = status
      res.writeHead(status, headers)
      res.end(body)
    }
    if (req.headers.origin !== origin || !req.url.startsWith('/fixture/')) return send(403)
    if (id !== 'A' || path !== 'models/rmvpe.bin' || method !== 'HEAD')
      res.setHeader('Access-Control-Allow-Origin', origin)
    else ev.noCORS = true
    res.setHeader('Access-Control-Allow-Headers', 'If-Range, Range')
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS')
    res.setHeader(
      'Access-Control-Expose-Headers',
      'ETag, Content-Range, Accept-Ranges, Content-Encoding, Retry-After',
    )
    res.setHeader('cache-control', 'no-store')
    if (method === 'OPTIONS') return send(204)
    if (path === 'models/manifest.json')
      return send(200, JSON.stringify(manifest), { 'content-type': 'application/json' })
    const data = payload.get(path)
    if (!data) return send(404)
    const length = data.length
    const headers = {
      'accept-ranges': 'bytes',
      'content-length': length,
      'content-type': 'application/octet-stream',
      etag: '"same-' + sha(data) + '"',
    }
    if (method === 'HEAD') return send(200, undefined, headers)
    if (method !== 'GET' || !approved) return send(403)
    if (id === 'A' && path.includes('hubert')) {
      const start = Math.floor(length / 2)
      if (req.headers.range) {
        if (
          req.headers.range !== 'bytes=' + start + '-' ||
          req.headers['if-range'] !== headers.etag
        )
          return send(412)
        return send(206, data.subarray(start), {
          ...headers,
          'content-length': length - start,
          'content-range': 'bytes ' + start + '-' + (length - 1) + '/' + length,
        })
      }
      ev.code = 200
      ev.cut = start
      res.writeHead(200, headers)
      res.write(data.subarray(0, start))
      setTimeout(() => res.destroy(), 240)
      return
    }
    if (id === 'A' && path.includes('rmvpe')) {
      const damaged = Buffer.from(data)
      damaged[0] ^= 1
      ev.flipped = true
      return send(200, damaged, headers)
    }
    ev.digest = sha(data)
    return send(200, data, headers)
  })
  servers.push(server)
  return new Promise((resolve, reject) => {
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () =>
      resolve('https://127.0.0.1:' + server.address().port + '/fixture/'),
    )
  })
}
try {
  for (const id of ['A', 'B']) urls.push(await endpoint(id))
  for (const [key, item] of Object.entries(manifest))
    for (const source of urls)
      permits.push({
        profile: 'private-base',
        key,
        sha256: item.sha256,
        bytes: item.totalSize,
        source,
        license: 'Original synthetic operator fixtures for this test only',
      })
  const log = await runUi(
    async (ctx) => {
      const { log, by, page, context, goto, snap, idle } = ctx
      const startTime = Date.now()
      log.chapters = []
      const beat = async (name) => {
        if (film) {
          log.chapters.push({ name, t: Date.now() - startTime })
          await page.waitForTimeout(1100)
        }
      }
      await beat('本机 HTTPS 接口校准')
      const click = (el) => (mobile ? el.tap() : el.click())
      await install(ctx, 40000, false)
      await beat('导入自制无训练权重的 ONNX 探针')
      await goto('quick')
      await by('audio-files').setInputFiles(signal(40000, 2, 198, '镜像接口校准.wav'))
      await page.locator('.stats-strip').waitFor()
      await idle()
      await goto('models')
      await click(page.locator('summary').filter({ hasText: '授权来源清单' }))
      page.once('dialog', async (d) => {
        assert.equal(d.type(), 'confirm')
        assert(urls.every((r) => d.message().includes(r)))
        await d.accept()
      })
      await by('grants').setInputFiles({
        name: 'fixture.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(permits)),
      })
      await page
        .locator('summary')
        .filter({ hasText: '授权来源清单 · 4' })
        .waitFor({ timeout: 12000 })
      await idle()
      await beat('两台临时回环服务器的许可清单')
      await click(page.getByRole('switch', { name: '仅使用本机文件' }))
      const row = page.locator('.catalog .model-row').filter({ hasText: '接口探针' })
      const start = row.locator('[data-install]')
      await start.waitFor({ timeout: 15000 })
      assert.equal(events.length, 0)
      await click(start)
      await by('approve-download').waitFor({ timeout: 25000 })
      assert(events.some((x) => x.id === 'A' && x.noCORS))
      assert(
        events.some((x) => x.id === 'B' && x.path === 'models/rmvpe.bin' && x.method === 'HEAD'),
      )
      assert.equal(events.filter((x) => x.method === 'GET' && x.path.endsWith('.bin')).length, 0)
      await beat('下载确认，已检查两个来源')
      await snap(mark + '-01-authorized')
      approved = true
      await click(by('approve-download'))
      await idle()
      const error = page.locator('.repair-card')
      if (await error.count()) throw Error(await error.innerText())
      await beat('校验与断点续传完成')
      await goto('quick')
      await by('pick').filter({ hasText: '接口探针' }).waitFor()
      assert(
        events.some((x) => x.code === 206 && x.range && x.conditional),
        'resumed with validators',
      )
      assert(events.some((x) => x.id === 'A' && x.flipped))
      assert(events.some((x) => x.id === 'B' && x.digest === manifest['rmvpe.onnx'].sha256))
      assert(events.every((x) => !x.confidential))
      assert.equal(
        events.filter((x) => x.method === 'GET' && x.path === 'models/hubert.bin' && !x.range)
          .length,
        1,
      )
      log.requestsBeforeApproval = events.filter((x) => !x.approved).length
      log.approvedManifests = manifest
      const before = events.length
      await context.setOffline(true)
      await beat('断开网络，复用依赖')
      await click(by('quick-render'))
      await by('delivery').waitFor({ timeout: 65000 })
      await idle()
      await snap(mark + '-02-offline')
      await click(by('delivery'))
      const s = scanArchive((await receive(ctx, 'project', mark)).b)
      assert.equal(s.bounce.raw[0].vocal.length, 80000)
      log.frames = s.bounce.raw[0].vocal.length
      log.master = s.bounce.master.id
      assert.equal(before, events.length)
      log.cacheReuse = true
      log.excludesListening = true
      log.events = events
      await beat('校准结果仅用于接口验证')
      log.elapsedMs = Date.now() - startTime
    },
    { mobile, port, video: film, relayFixtures: urls, loopbackCert: tls.trust },
  )
  if (film) {
    renameSync(log.file, join(folder, mark + '-capture.webm'))
    delete log.file
  }
  writeFileSync(folder + '/' + mark + '.json', JSON.stringify(log, null, 2) + '\n')
  console.log(mark, 'verified', events.length, 'events', log.frames, 'frames')
} finally {
  for (const server of servers) {
    server.close()
    server.closeAllConnections()
  }
  writeFileSync(folder + '/' + mark + '-network.json', JSON.stringify(events, null, 2) + '\n')
}
