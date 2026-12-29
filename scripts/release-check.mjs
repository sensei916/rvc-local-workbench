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
console.log('Release audit OK', release)
