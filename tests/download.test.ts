import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import test from 'node:test'
import { download, inspectDownload, sha } from '../src/engine/assets/download'
import { clearDownloadParts, keepDownloadParts, readDownloadPart } from '../src/engine/assets/download-cache'

test('only approved and digest-verified chunks are resumed and never appear as a complete model', async () => {
  const previous = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('https://studio.example/'), configurable: true,
  })
  const origin = 'https://download-resume.example/'
  const bytes = [Uint8Array.of(11, 2), Uint8Array.of(7, 4), Uint8Array.of(6, 8)]
  const paths = bytes.map((_, i) => 'models/resume-' + i + '.bin')
  const full = Uint8Array.from(bytes.flatMap(x => Array.from(x)))
  const whole = await sha(full.buffer)
  const hashes = await Promise.all(bytes.map(x => sha(x.buffer)))
  const manifest = {
    'resume.onnx': { chunks: paths, chunkSha256: hashes, totalSize: full.length, sha256: whole },
  }
  const call = { get: [] as number[], head: 0, saves: 0 }
  let sabotage = false
  const save = async (_: string, blob: Blob, hash: string) => {
    assert.equal(hash, whole)
    assert.equal(await sha(await blob.arrayBuffer()), whole)
    call.saves++
  }
  globalThis.fetch = async (input, init) => {
    const pathname = new URL(String(input)).pathname.slice(1)
    if (pathname === 'models/manifest.json') return Response.json(manifest)
    const i = paths.indexOf(pathname)
    assert.notEqual(i, -1)
    if (init?.method === 'HEAD') {
      call.head++
      return new Response(null, { headers: { 'content-type': 'application/octet-stream' } })
    }
    call.get.push(i)
    return new Response(sabotage && i === 1 ? new Uint8Array(2) : bytes[i])
  }
  try {
    await inspectDownload(['resume.onnx'], [origin], {}, {})
    assert.equal(call.head, 1)
    assert.deepEqual(call.get, [])
    const cancel = new AbortController()
    await assert.rejects(
      download(['resume.onnx'], [origin], {}, { parallel: 1, signal: cancel.signal },
        p => { if (p > 0) cancel.abort() }, save),
      { name: 'AbortError' },
    )
    assert.deepEqual(call.get, [0])
    assert.equal(call.saves, 0)
    const stageKey = whole + '/0/' + hashes[0]
    assert.ok(await readDownloadPart(stageKey))
    sabotage = true
    call.get.length = 0
    await assert.rejects(download(['resume.onnx'], [origin], {}, { parallel: 1 }, () => {}, save), /SHA-256/)
    assert.ok(call.get.every(i => i === 1))
    assert.equal(call.saves, 0)
    assert.ok(await readDownloadPart(stageKey), 'an unrelated valid part survives a corrupt transfer')
    // Override the staging row between fresh attempts and ensure the digest is checked again.
    await keepDownloadParts([{ key: stageKey, data: new Blob([Uint8Array.of(255, 12)]) }])
    sabotage = false
    call.get.length = 0
    await download(['resume.onnx'], [origin], {}, { parallel: 1 }, () => {}, save)
    assert.deepEqual(call.get, [0, 1, 2])
    assert.equal(call.saves, 1)
    assert.equal(await readDownloadPart(stageKey), undefined)
  } finally {
    globalThis.fetch = previous
    Reflect.deleteProperty(globalThis, 'location')
    await clearDownloadParts()
  }
})

test('a 429 Retry-After stops the pool without mirror hopping, including on retry', async () => {
  const previous = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('https://studio.example/'), configurable: true,
  })
  const roots = ['https://slowdown.example/', 'https://fallback.example/']
  const data = Uint8Array.of(1, 2, 3)
  const digest = await sha(data.buffer)
  let hits: string[] = []
  globalThis.fetch = async (input) => {
    const u = new URL(String(input))
    if (u.pathname === '/models/manifest.json')
      return Response.json({ 'wait.onnx': {
        chunks: ['models/slowdown.bin'], sha256: digest, totalSize: 3,
      } })
    hits.push(u.origin)
    return new Response(null, { status: 429, headers: { 'Retry-After': '120' } })
  }
  try {
    const run = () => download(['wait.onnx'], roots, {}, {}, () => {}, async () => {
      assert.fail('rate-limited bytes must not be saved')
    })
    await assert.rejects(run(), /HTTP 429 · Retry-After 120s/)
    assert.deepEqual(hits, ['https://slowdown.example'])
    hits = []
    await assert.rejects(run(), /HTTP 429 · Retry-After (119|120)s/)
    assert.deepEqual(hits, [])
  } finally {
    globalThis.fetch = previous
    Reflect.deleteProperty(globalThis, 'location')
  }
})

test("consent requires positive HEAD, with missing and transient/SPAs distinguished", async () => {
  const previous = globalThis.fetch;
  Object.defineProperty(globalThis, "location", {
    value: new URL("https://studio.example/"),
    configurable: true,
  });
  const roots = ["https://primary.example/", "https://backup.example/"];
  const key = "verify-head.onnx",
    file = "models/test-file.bin";
  const data = Uint8Array.of(2, 8, 6);
  const expected = await sha(data.buffer);
  let replies: Array<Response | Error> = [];
  let seen: string[] = [];
  globalThis.fetch = async (input, init) => {
    const u = new URL(String(input));
    if (u.pathname === "/models/manifest.json")
      return Response.json({
        [key]: { chunks: [file], sha256: expected, totalSize: 3 },
      });
    assert.equal(
      init?.method,
      "HEAD",
      "pre-consent model body must never be requested",
    );
    assert.equal(u.pathname, "/" + file);
    seen.push(u.origin);
    const reply = replies[u.origin === new URL(roots[0]).origin ? 0 : 1];
    if (reply instanceof Error) throw reply;
    return reply!;
  };
  const has = (type: string | null, length: number | null) => {
    const headers = new Headers();
    if (type !== null) headers.set("Content-Type", type);
    if (length !== null) headers.set("Content-Length", String(length));
    return new Response(null, { status: 200, headers });
  };
  const before = () => inspectDownload([key], roots, {}, {});
  try {
    replies = [new Response(null, { status: 404 }), new TypeError("timed out")];
    await assert.rejects(before(), /MODEL SOURCE AVAILABILITY UNKNOWN/);
    assert.equal(seen.length, 2);
    replies = [
      new Response(null, { status: 404 }),
      new Response(null, { status: 410 }),
    ];
    await assert.rejects(before(), /MODEL SOURCE NOT PUBLISHED/);
    replies = [has("text/html", 3), has("application/json", 3)];
    await assert.rejects(before(), /MODEL SOURCE AVAILABILITY UNKNOWN/);
    replies = [
      has("application/octet-stream", 2),
      has("application/octet-stream", 0),
    ];
    await assert.rejects(before(), /MODEL SOURCE AVAILABILITY UNKNOWN/);
    replies = [has(null, null), new Response(null, { status: 405 })];
    await assert.rejects(before(), /MODEL SOURCE AVAILABILITY UNKNOWN/);
    replies = [
      new TypeError("transient network failure"),
      has("binary/octet-stream", 3),
    ];
    assert.deepEqual(await before(), {
      keys: [key],
      bytes: 3,
      completeSize: true,
      paired: false,
    });
    seen = [];
    replies = [has("application/octet-stream", 3)];
    assert.equal((await before()).bytes, 3);
    assert.deepEqual(seen, ["https://primary.example"]);
  } finally {
    globalThis.fetch = previous;
    Reflect.deleteProperty(globalThis, "location");
  }
});
