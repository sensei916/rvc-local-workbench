import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { cacheInfo, prepare, local, clear, sha } from '../src/engine/store'

test('static chunks, exact hash, reuse, corrupt chunk rejection, clear', async () => {
  const old = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('http://localhost:8888/studio/'),
    configurable: true,
  })
  const a = Uint8Array.of(1, 2, 3),
    b = Uint8Array.of(4, 5, 6),
    all = Uint8Array.of(...a, ...b)
  const key = 'hubert.onnx',
    spec = {
      chunks: ['models/part1.bin', 'models/part2.bin'],
      chunkSha256: [await sha(a.buffer), await sha(b.buffer)],
      totalSize: 6,
      sha256: await sha(all.buffer),
    }
  let requests = 0,
    bad = false
  globalThis.fetch = async (input, init) => {
    const url = String(input)
    assert.ok(url.startsWith('http://localhost:8888/studio/models/'))
    assert.equal(init?.credentials, 'omit')
    assert.equal(init?.body, undefined)
    requests++
    if (url.endsWith('manifest.json')) return Response.json({ [key]: spec })
    return new Response(url.endsWith('1.bin') || bad ? a : b)
  }
  try {
    const progress: number[] = []
    await prepare([key], './', (_, v) => progress.push(v))
    assert.equal(progress.at(-1), 1)
    assert.deepEqual(new Uint8Array(await local(key)), all)
    await prepare([key], './', () => {})
    assert.equal(requests, 3)
    await clear()
    bad = true
    await assert.rejects(
      prepare([key], './', () => {}),
      /SHA-256/,
    )
    assert.equal((await cacheInfo()).items.length, 0)
    bad = false
    spec.sha256 = '0'.repeat(64)
    await assert.rejects(
      prepare([key], './', () => {}),
      /SHA-256/,
    )
    spec.sha256 = ''
    await assert.rejects(
      prepare([key], './', () => {}),
      /DIGEST/,
    )
    assert.equal((await cacheInfo()).items.length, 0)
  } finally {
    globalThis.fetch = old
    Reflect.deleteProperty(globalThis, 'location')
  }
})
