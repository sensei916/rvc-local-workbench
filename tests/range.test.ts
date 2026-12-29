import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import test from 'node:test'
import { download, sha } from '../src/engine/assets/download'
test('a truncated body resumes only with an exact 206 interval and unchanged strong ETag', async () => {
  const original = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('https://studio.example/'),
    configurable: true,
  })
  const full = Uint8Array.from([9, 7, 3, 6, 2, 1, 3, 5, 2]),
    key = 'range.onnx',
    pin = await sha(full.buffer)
  const spec = {
    chunks: ['models/range.bin'],
    totalSize: full.length,
    chunkSha256: [pin],
    sha256: pin,
  }
  const calls: string[] = []
  let changed = false,
    saved = 0
  try {
    globalThis.fetch = async (input, opts) => {
      const path = new URL(String(input)).pathname
      if (path.endsWith('manifest.json')) return Response.json({ [key]: spec })
      if (!path.endsWith('range.bin')) return new Response(null, { status: 404 })
      const head = new Headers(opts?.headers)
      if (!head.has('range')) {
        calls.push('body')
        return new Response(full.slice(0, 4), {
          headers: { 'content-length': '9', 'accept-ranges': 'bytes', etag: '"a"' },
        })
      }
      assert.equal(head.get('range'), 'bytes=4-')
      assert.equal(head.get('if-range'), '"a"')
      calls.push('tail')
      return new Response(full.slice(4), {
        status: 206,
        headers: { 'content-range': 'bytes 4-8/9', etag: changed ? '"b"' : '"a"' },
      })
    }
    const run = () =>
      download(
        [key],
        ['https://assets.example/'],
        { [key]: pin },
        {},
        () => {},
        async (k, blob, expected) => {
          assert.equal(k, key)
          assert.equal(await sha(await blob.arrayBuffer()), expected)
          saved++
        },
      )
    await run()
    assert.deepEqual(calls, ['body', 'tail'])
    assert.equal(saved, 1)
    changed = true
    await assert.rejects(run(), /RANGE RESPONSE/)
    assert.equal(saved, 1)
  } finally {
    globalThis.fetch = original
    Reflect.deleteProperty(globalThis, 'location')
  }
})
