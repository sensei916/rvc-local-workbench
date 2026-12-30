import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const read = (name) => readFileSync('dist/' + name)
const { release, entries } = JSON.parse(read('offline-assets.json'))
const index = read('index.html').toString()
assert(
  index.includes('Content-Security-Policy') &&
    index.includes('wasm-unsafe-eval') &&
    !index.includes("'unsafe-eval'"),
)
assert(!/(?:src|href)="(?:https?:|\/)/.test(index))
assert.ok(read('sw.js').toString().includes(release))
const listed = new Set(entries.map((e) => e.name))
assert.equal(entries.length, listed.size)
for (const e of entries) {
  const bytes = read(e.name)
  assert.equal(bytes.length, e.bytes, e.name)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), e.sha256, e.name)
}
for (const name of [
  'index.html',
  'engine.js',
  'manifest.webmanifest',
  'vela-192.png',
  'vela-safe-512.png',
  'licenses/index.html',
  'licenses/GPL-3.txt',
  'licenses/Liquid-Glass-MIT.txt',
  'licenses/dependencies.md',
])
  assert.ok(listed.has(name), name)
for (const f of readdirSync('dist', { recursive: true, withFileTypes: true }).filter((e) =>
  e.isFile(),
)) {
  const name = (f.parentPath + '/' + f.name).replaceAll('\\', '/').slice(5)
  assert.ok(listed.has(name) || ['sw.js', 'offline-assets.json'].includes(name), name)
  assert.ok(
    !/(?:^|\/)\.|\.(?:onnx|pth|pt|bin|wav|mp3|opus|flac|zip|log|pem|key|mp4|webm|map)$/i.test(name),
    name,
  )
}
assert.deepEqual(JSON.parse(readFileSync('src/engine/assets/authorized.json', 'utf8')), [])
const palettes = JSON.parse(readFileSync('src/engine/palette/catalog.json', 'utf8'))
const manifest = JSON.parse(read('palettes/models/manifest.json'))
const authorized = new Set()
for (const p of Object.values(palettes)) {
  const s = manifest[p.key]
  assert.equal(s.sha256, p.hash)
  assert.equal(s.totalSize, p.bytes)
  assert.equal(s.chunks.length, p.pieces)
  const parts = s.chunks.map((chunk, i) => {
    assert.match(chunk, /^models\/(?:lumen|amber)-\d\d\.afm$/)
    const name = 'palettes/' + chunk
    assert(!authorized.has(name) && listed.has(name))
    authorized.add(name)
    const data = read(name)
    assert.equal(createHash('sha256').update(data).digest('hex'), s.chunkSha256[i])
    return data
  })
  const bytes = Buffer.concat(parts)
  assert.equal(bytes.length, p.bytes)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), p.hash)
}
assert.deepEqual(new Set([...listed].filter((n) => n.endsWith('.afm'))), authorized)
assert.equal(Object.keys(manifest).length, Object.keys(palettes).length)
console.log('Release audit OK', release)
