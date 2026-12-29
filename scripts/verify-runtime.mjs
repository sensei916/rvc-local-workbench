import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const spec = JSON.parse(readFileSync('src/engine/parts.json', 'utf8'))
const input = {
  tts: '@echogarden/espeak-ng-emscripten/espeak-ng.data',
  wasm: 'onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm',
}
const expected = []
for (const [key, { chunks, sha256, length }] of Object.entries(spec)) {
  expected.push(...chunks)
  const parts = chunks.map((name) => {
    assert.match(name, /^(tts|wasm)-[a-f0-9]{12}-\d+\.part$/)
    return readFileSync('public/runtime/' + name)
  })
  const raw = gunzipSync(Buffer.concat(parts), { maxOutputLength: length })
  assert.equal(raw.length, length)
  assert.equal(createHash('sha256').update(raw).digest('hex'), sha256)
  assert(
    raw.equals(readFileSync('node_modules/' + input[key])),
    'Runtime and locked dependency differ: ' + key,
  )
  console.log(key, chunks.length, 'chunks', length, 'bytes', sha256)
}
assert.deepEqual(readdirSync('public/runtime').sort(), expected.sort())
