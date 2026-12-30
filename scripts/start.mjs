// Optional Node 20+ fallback for the bundled preview. No network dependencies.
import { createServer } from 'node:http'
import { readFileSync, realpathSync } from 'node:fs'
import { extname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
const base = '/studio-3/',
  host = '127.0.0.1',
  port = 41872
const address = host + ':' + port
const dir = realpathSync(fileURLToPath(new URL('./studio-3/', import.meta.url)))
const files = new Map()
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
}
function load(name, entry) {
  if (
    !/^[a-zA-Z0-9_.\/-]+$/.test(name) ||
    name.split('/').some((s) => !s || s.startsWith('.')) ||
    files.has(name)
  )
    throw Error('Invalid application asset')
  const file = realpathSync(join(dir, name))
  if (!file.startsWith(dir + sep)) throw Error('Invalid application path')
  const data = readFileSync(file)
  if (
    entry &&
    (data.length !== entry.bytes ||
      createHash('sha256').update(data).digest('hex') !== entry.sha256)
  )
    throw Error('File integrity · ' + name)
  files.set(name, data)
  return data
}
const manifest = JSON.parse(load('offline-assets.json').toString())
if (
  !load('sw.js')
    .toString()
    .startsWith('const RELEASE=' + JSON.stringify(manifest.release) + '\n')
)
  throw Error('Release does not match')
for (const entry of manifest.entries) load(entry.name, entry)
const server = createServer((req, res) => {
  if (req.headers.host !== address) {
    res.writeHead(403)
    return res.end()
  }
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { allow: 'GET, HEAD' })
    return res.end()
  }
  const path = req.url.split('?')[0]
  if (path === '/' || path === base.slice(0, -1)) {
    res.writeHead(302, { location: base })
    return res.end()
  }
  const key = path.startsWith(base)
    ? path.slice(base.length) + (path.endsWith('/') ? 'index.html' : '')
    : ''
  const data = files.get(key)
  if (!data) {
    res.writeHead(404)
    return res.end()
  }
  const isTone = key.endsWith('.afm')
  const etag = isTone ? '"' + createHash('sha256').update(data).digest('hex') + '"' : ''
  const range =
    isTone && (!req.headers['if-range'] || req.headers['if-range'] === etag)
      ? /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
      : null
  const start = range ? Number(range[1]) : 0,
    end = range && range[2] ? Math.min(data.length - 1, Number(range[2])) : data.length - 1
  if (start > end || start >= data.length) {
    res.writeHead(416, { 'Content-Range': 'bytes */' + data.length })
    return res.end()
  }
  res.writeHead(range ? 206 : 200, {
    ...(isTone ? { ETag: etag, 'Accept-Ranges': 'bytes' } : {}),
    ...(range ? { 'Content-Range': 'bytes ' + start + '-' + end + '/' + data.length } : {}),
    'content-type': mime[extname(key)] || 'application/octet-stream',
    'content-length': end - start + 1,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
  })
  res.end(req.method === 'GET' ? data.subarray(start, end + 1) : undefined)
})
server.on('error', (err) => {
  console.error('请先关闭已打开的预览。Unable to start.', err.code)
  process.exitCode = 1
})
server.listen(port, host, () =>
  console.log(
    '在此电脑上打开 / Open  http://' + address + base + '\n按 Ctrl+C 停止 / Press Ctrl+C to stop.',
  ),
)
