import { createServer } from 'node:http'
import { createServer as tls } from 'node:https'
import { readFileSync, createReadStream } from 'node:fs'
import { extname, resolve } from 'node:path'
const mime = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
export async function pair(port = 4788, config = {}) {
  const previous = process.env.BASELINE_DIST
  if (!previous) throw Error('Set BASELINE_DIST to the locked Resonance static release')
  const versions = new Map()
  for (const [scope, path] of [
    ['studio-next', previous],
    ['studio-3', process.env.CURRENT_DIST || 'dist'],
  ]) {
    const root = resolve(path)
    const info = JSON.parse(readFileSync(resolve(root, 'offline-assets.json')))
    const keys = new Set([...info.entries.map((x) => x.name), 'sw.js', 'offline-assets.json'])
    versions.set(scope, { root, keys, release: info.release })
  }
  const base = '/rvc-local-workbench/'
  const handle = (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1')
    if (url.pathname === base) {
      res.writeHead(302, { Location: base + (config.aurora ? 'studio-3/' : 'studio-next/') })
      return res.end()
    }
    const [folder, scope, ...rest] = decodeURIComponent(url.pathname).slice(1).split('/')
    const name = rest.join('/') || 'index.html'
    if (config.fixture?.({ name, scope, req, res, url })) return
    const record = versions.get(scope)
    if (
      folder !== 'rvc-local-workbench' ||
      !record?.keys.has(name) ||
      !['GET', 'HEAD'].includes(req.method)
    ) {
      res.writeHead(404)
      res.end()
      return
    }
    const headers = {
      'Content-Type': mime[extname(name)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    }
    res.writeHead(200, headers)
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    const stream = createReadStream(resolve(record.root, name))
    stream.on('error', () => res.destroy())
    stream.pipe(res)
  }
  const host = config.tls
    ? tls(config.tls, handle)
    : config.cert
      ? tls({ cert: readFileSync(config.cert), key: readFileSync(config.key) }, handle)
      : createServer(handle)
  await new Promise((ok, fail) => host.once('error', fail).listen(port, '127.0.0.1', ok))
  return {
    base: (config.cert || config.tls ? 'https' : 'http') + '://127.0.0.1:' + port + base,
    releases: [...versions.values()].map((r) => r.release),
    close: () => {
      host.closeAllConnections()
      host.close()
    },
  }
}
