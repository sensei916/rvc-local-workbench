import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { download, inspectDownload, sha } from '../src/engine/assets/download'
import { getDownloadCooldown } from '../src/engine/assets/download-cache'
const bytes = Uint8Array.of(21, 51, 81, 12)
const key = 'private.onnx'
async function rig(
  tag: string,
  fn: (roots: string[], pins: Record<string, string>, manifest: () => Response) => Promise<void>,
) {
  const before = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('https://local.example/studio-3/'),
    configurable: true,
  })
  const roots = ['https://' + tag + '.example/', 'https://mirror-' + tag + '.example/']
  const hash = await sha(bytes.buffer)
  const manifest = () =>
    Response.json({
      [key]: {
        chunks: ['models/private-0.bin'],
        chunkSha256: [hash],
        sha256: hash,
        totalSize: bytes.length,
      },
    })
  try {
    await fn(roots, { [key]: hash }, manifest)
  } finally {
    globalThis.fetch = before
    Reflect.deleteProperty(globalThis, 'location')
  }
}
for (const [i, stage] of ['manifest', 'head'].entries())
  test(
    'AU-0' + (8 + i) + ' ' + stage + ' throttling stops all mirror hops until expiry',
    async () => {
      await rig(stage, async (roots, pins, manifest) => {
        const seen: string[] = []
        globalThis.fetch = async (input, init) => {
          const u = new URL(String(input))
          seen.push(u.origin)
          if (init?.method !== 'HEAD' && stage === 'head') return manifest()
          if (u.origin === new URL(roots[0]).origin)
            return new Response(null, { status: 429, headers: { 'retry-after': '60' } })
          return init?.method === 'HEAD'
            ? new Response(null, {
                headers: { 'content-length': '4', 'content-type': 'application/octet-stream' },
              })
            : manifest()
        }
        const plan = () => inspectDownload([key], roots, pins, {})
        await assert.rejects(plan(), /429/)
        assert.equal(new Set(seen).size, 1)
        assert.ok((await getDownloadCooldown(new URL(roots[0]).origin)) > Date.now())
        seen.length = 0
        await assert.rejects(plan(), /429/)
        assert.deepEqual(seen, [])
      })
    },
  )
test('AU-10 duplicated requests for one revision only download and commit once', async () => {
  await rig('collapse', async (roots, pins, manifest) => {
    let bodies = 0,
      commits = 0
    globalThis.fetch = async (input) => {
      if (String(input).endsWith('manifest.json')) return manifest()
      bodies++
      return new Response(bytes)
    }
    await download(
      [key, key],
      roots,
      pins,
      {},
      () => {},
      async (_k, b, h) => {
        assert.equal(await sha(await b.arrayBuffer()), h)
        commits++
      },
    )
    assert.deepEqual({ bodies, commits }, { bodies: 1, commits: 1 })
  })
})
test('approved multi-origin network fails over on 403, 404, interruption, bad bytes and CORS', async () => {
  for (const problem of ['403', '404', 'CORS', 'wrong', 'truncated']) {
    await rig('fallback-' + problem.toLowerCase(), async (roots, pins, manifest) => {
      const hits: string[] = []
      globalThis.fetch = async (input) => {
        const u = new URL(String(input))
        if (u.pathname.endsWith('manifest.json')) return manifest()
        hits.push(u.origin)
        if (u.origin === new URL(roots[1]).origin) return new Response(bytes)
        if (problem === 'CORS') throw new TypeError('Failed to fetch')
        if (problem === 'wrong') return new Response(Uint8Array.of(3, 3, 3, 3))
        if (problem === 'truncated')
          return new Response(bytes.slice(0, 2), { headers: { 'content-length': '4' } })
        return new Response(null, { status: Number(problem) })
      }
      let saved = 0
      await download(
        [key],
        roots,
        pins,
        {},
        () => {},
        async (_k, b, h) => {
          assert.equal(await sha(await b.arrayBuffer()), h)
          saved++
        },
      )
      assert.deepEqual(
        hits,
        roots.map((v) => new URL(v).origin),
      )
      assert.equal(saved, 1)
    })
  }
})
