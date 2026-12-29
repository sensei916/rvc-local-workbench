import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {
  inspect,
  parameters,
  presets,
  controls,
} from '../src/engine/analysis/doctor'
import { excerpt, timeline } from '../src/engine/pipelines/range'
import {
  voices,
  prepare,
  clear,
  cacheInfo,
  local,
  sha,
} from '../src/engine/store'
import { download, resolveResources } from '../src/engine/assets/download'
import { validateSignature } from '../src/engine/assets/signature'
import {
  listVoices,
  setCollection,
  getHistory,
  remember,
  clearHistory,
} from '../src/engine/assets/library'
import { gate, master, peak, amp, lufs, finish } from '../src/engine/dsp'
import { safeNeighbor, defaults } from '../src/engine/pitch'
import { inspectMp3Duration } from '../src/engine/runtime/mp3'
import { mp3, wav } from '../src/engine/audio'
import { join, windows, overlap } from '../src/engine/windows'

test('audio health, stereo music, highlight, clipping and silence', () => {
  const rate = 40000,
    x = new Float32Array(13 * rate)
  x.fill(0, 0, 3 * rate)
  for (let i = rate * 3; i < x.length; i++)
    x[i] = 0.2 * Math.sin((i * 440 * Math.PI) / rate)
  const info = inspect({ rate, channels: [x] })
  assert.equal(info.bestStartSec, 3)
  assert.equal(info.bestEndSec, 13)
  assert.equal(info.isSong, false)
  assert.equal(info.clipped, false)
  assert.ok(Number.isFinite(info.lufs))
  const y = x.map(
    (v, i) => v * 0.5 + 0.2 * Math.sin((i * 880 * Math.PI) / rate),
  )
  y[0] = 1
  const music = inspect({ rate, channels: [x, y] })
  assert.ok(music.isSong && music.clipped)
  assert.equal(
    inspect({ rate, channels: [new Float32Array(12000)] }).isSong,
    false,
  )
})
test('presets retain overrides, no transposition for a wide song, no invented pitch', () => {
  const hz = new Float32Array(100).fill(180)
  const all = Object.keys(presets).map((k) =>
    parameters(hz, voices[0], false, k as keyof typeof presets, { pitch: 0 }),
  )
  assert.equal(new Set(all.map((s) => s.controls.protect)).size, 4)
  assert.ok(all.every((s) => s.controls.pitch === 0))
  assert.equal(parameters(hz, voices[0], false).controls.pitch, 12)
  assert.equal(
    parameters(hz.fill(700, 0, 25), voices[0], true).controls.pitch,
    0,
  )
  assert.equal(parameters(hz.fill(0), voices[0], false).reliable, false)
  assert.throws(() => controls({ indexRate: NaN }))
  assert.throws(() => controls({ filterRadius: 1.5 }))
})
test('padding, trimming at a sample boundary, chorus cues and range limits', () => {
  const t = { rate: 48000, channels: [new Float32Array(15 * 48000)] }
  const a = excerpt(t, [2, 12])
  assert.equal(a.input.channels[0].length, 12 * 48000)
  const x = new Float32Array(12 * 40000)
  x[40012] = 0.7
  assert.equal(a.trim({ rate: 40000, channels: [x] }).channels[0][12], x[40012])
  assert.equal(
    a.trim({ rate: 40000, channels: [x] }).channels[0].length,
    400000,
  )
  assert.throws(() => excerpt(t, [1, 12]))
  assert.throws(() => excerpt(t, [0, NaN]))
  const cues = [
    { start: 0, id: 'a' },
    { start: 3, id: 'b' },
    { start: 4, id: 'c' },
  ]
  assert.deepEqual(timeline(cues, 3, 5, 15), [
    { start: 0, id: 'b' },
    { start: 1, id: 'c' },
  ])
  assert.throws(() => timeline(cues.reverse(), 0, 1, 15))
})
test('limited retrieval displacement on extreme centroids', () => {
  const q = new Float32Array(256).fill(0.125)
  const out = safeNeighbor(q, { d: 256, n: 1, centers: q.map(() => 1e15) })
  assert.ok(out.every((x) => x > 0.125 && x < 0.276))
})
test('short digital edges, no mute on nearby weak voice', () => {
  const src = new Float32Array(40000).fill(0.0001, 4000, 36000)
  const z = gate(
    src,
    src.map(() => 0.02),
    40000,
  )
  assert.ok(
    z.slice(0, 4000).every((x) => x === 0) &&
      z.slice(36000).every((x) => x === 0),
  )
  assert.equal(z[4000], Math.fround(0.02))
})
test('four-phase guard on stress signal, no bypass on nonfinite input', () => {
  const x = Float32Array.from(
    { length: 48000 },
    (_, i) => Math.cos(i * Math.PI * 0.5 + 0.7854) * 1.23,
  )
  assert.ok(peak([x]) > 1)
  assert.ok(peak(master([x], 48000)) <= amp(-1))
  assert.throws(() => master([x], 0))
  assert.throws(() => master([x.fill(Infinity)], 48000))
})
test('buffered and streaming join agree on frequency, envelope, loudness and true peak', () => {
  const r = 40000,
    n = r * 8 + 87,
    x = Float32Array.from(
      { length: n },
      (_, i) =>
        0.17 * Math.sin((2 * Math.PI * i * 210) / r) +
        0.023 * Math.sin((2 * Math.PI * i * 5000) / r),
    )
  const y = new Float32Array(n)
  for (const { pos, count } of windows(Math.ceil(n / 400)))
    join(
      y,
      x.subarray(pos * 400, (pos + count) * 400),
      pos * 400,
      overlap * 400,
    )
  const post = (a: Float32Array) => master([finish(x, a, r, 1)], r, [x])[0]
  const a = post(x),
    b = post(y)
  const f0 = (v: Float32Array) =>
    v.reduce((s, x, i) => s + Number(x >= 0 && v[i - 1] < 0), 0)
  assert.equal(f0(a), f0(b))
  assert.equal(lufs([a], r), lufs([b], r))
  assert.equal(peak([a]), peak([b]))
  assert.deepEqual(a, b)
})
test('WAV16 interleaving, MPEG frame duration and truncated file', async () => {
  const x = new Float32Array(48000).fill(0.25)
  const data = new DataView(
    await wav(
      { rate: 48000, channels: [x, x.map((v) => -v)] },
      16,
    ).arrayBuffer(),
  )
  assert.equal(data.getUint16(20, true), 1)
  assert.equal(data.getUint16(34, true), 16)
  assert.equal(data.getInt16(44, true), 8192)
  assert.equal(data.getInt16(46, true), -8192)
  const bytes = await mp3({ rate: 48000, channels: [x] })
  const info = await inspectMp3Duration(bytes)
  assert.ok(info && info.duration >= 1 && info.duration < 1.06)
  assert.equal(await inspectMp3Duration(bytes.slice(0, -5)), null)
})
test('collection filtering and history capped at ten complete records', async () => {
  await setCollection('test', ['arona', 'arona'])
  assert.equal(
    (await listVoices({ query: 'ARON', collection: 'test' })).length,
    1,
  )
  await setCollection('test', null)
  for (let i = 0; i < 12; i++)
    await remember({
      audio: new Blob(['test']),
      params: { arona: defaults },
      modelIds: ['arona'],
      mode: 'voice',
      segments: [],
    })
  assert.equal((await getHistory()).length, 10)
  await clearHistory()
  assert.equal((await getHistory()).length, 0)
})
test('malformed graph rejected, legacy hash conflicts fail, revision metadata wins', () => {
  assert.throws(() =>
    validateSignature(new Uint8Array([58, 250, 12]).buffer, 'rmvpe.onnx'),
  )
  const hash = '1'.repeat(64),
    key = 'arona.onnx',
    m = { [key]: { chunks: ['models/old.bin'], sha256: '0'.repeat(64) } }
  assert.throws(() => resolveResources([key], m, { [key]: hash }))
  const [p] = resolveResources(
    [key],
    m,
    { [key]: hash },
    { models: [{ id: 'arona', chunks: ['models/new.bin'], sha256: hash }] },
  )
  assert.equal(p.spec.chunks[0], 'models/new.bin')
  assert.throws(() =>
    resolveResources(
      [key],
      { [key]: { chunks: ['models/../other.bin'], sha256: hash } },
      {},
    ),
  )
})
test('real parallel requests, mirror fallback, credential-free, interrupted writes never cached', async () => {
  const old = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('http://localhost:8888/'),
    configurable: true,
  })
  const a = Uint8Array.of(1, 2, 3),
    all = Uint8Array.of(...a, ...a)
  const partHash = await sha(a.buffer)
  const key = 'test.data',
    spec = {
      chunks: ['models/1.bin', 'models/2.bin'],
      sha256: await sha(all.buffer),
      totalSize: 6,
      chunkSha256: [partHash, partHash],
    }
  const roots = ['https://a.example/', 'https://b.example/']
  let active = 0,
    max = 0,
    retried = false
  const c = new AbortController()
  try {
    globalThis.fetch = async (u, opts) => {
      assert.equal(opts?.credentials, 'omit')
      const url = new URL(String(u))
      if (url.pathname.endsWith('manifest.json')) {
        if (url.hostname === 'b.example') throw Error('missing')
        return Response.json({ [key]: spec })
      }
      active++
      max = Math.max(active, max)
      await new Promise((r) => setTimeout(r, 4))
      active--
      if (url.hostname === 'a.example') return new Response(new Uint8Array(3))
      retried = true
      return new Response(a)
    }
    await prepare([key], roots, () => {})
    assert.ok(max >= 2 && retried)
    assert.deepEqual(new Uint8Array(await local(key)), all)
    await clear()
    await assert.rejects(
      prepare(
        [key],
        roots,
        (_, p) => {
          if (p > 0) c.abort()
        },
        { signal: c.signal },
      ),
      { name: 'AbortError' },
    )
    assert.equal((await cacheInfo()).items.length, 0)
    globalThis.fetch = async (u, o) =>
      new Promise((_, reject) =>
        o?.signal?.addEventListener('abort', () => reject(o.signal?.reason)),
      )
    await assert.rejects(
      download(
        [key],
        roots,
        {},
        { timeoutMs: 20 },
        () => {},
        async () => {},
      ),
      { name: 'TimeoutError' },
    )
  } finally {
    globalThis.fetch = old
    Reflect.deleteProperty(globalThis, 'location')
  }
})

test('only both known publisher endpoints can verify legacy chunks without pins', async () => {
  const { defaultMirrors } = await import('../src/engine/assets/download')
  const old = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('http://localhost:8888/'),
    configurable: true,
  })
  let mismatch = true,
    saves = 0
  const spec = { chunks: ['models/base/1.bin'], totalSize: 4 }
  globalThis.fetch = async (u) => {
    const path = String(u)
    if (path.endsWith('manifest.json'))
      return Response.json({ 'rmvpe.onnx': spec })
    if (path.endsWith('rvc-models.json'))
      return Response.json({
        baseModels: { rmvpe: { ...spec, name: 'rmvpe.onnx' } },
      })
    return new Response(
      Uint8Array.of(1, 2, 3, mismatch && path.includes('raw.') ? 4 : 5),
    )
  }
  const call = (mirrors: string[]) =>
    download(
      ['rmvpe.onnx'],
      mirrors,
      {},
      {},
      () => {},
      async () => {
        saves++
      },
    )
  try {
    await assert.rejects(call(defaultMirrors), /MIRROR SHA-256/)
    assert.equal(saves, 0)
    mismatch = false
    await assert.rejects(call([defaultMirrors[0]]), /DIGEST/)
    await assert.rejects(
      call(['https://one.example/', 'https://two.example/']),
      /DIGEST/,
    )
    await call(defaultMirrors)
    assert.equal(saves, 1)
  } finally {
    globalThis.fetch = old
    Reflect.deleteProperty(globalThis, 'location')
  }
})

test('model preflight does metadata/HEAD only and static bytes prefer the documented direct publisher', async () => {
  const { defaultMirrors, inspectDownload, publicStatic } = await import('../src/engine/assets/download')
  const old = globalThis.fetch
  Object.defineProperty(globalThis, 'location', {
    value: new URL('https://studio.example/'), configurable: true,
  })
  const key = 'fixture.onnx'
  const bytes = Uint8Array.of(14, 21, 5)
  const expected = await sha(bytes.buffer)
  const spec = { chunks: ['models/fixture.bin'], totalSize: bytes.length, sha256: expected }
  let present = true
  const calls: Array<{ url: string; method: string }> = []
  globalThis.fetch = async (s, req) => {
    const url = String(s), method = req?.method || 'GET'
    calls.push({ url, method })
    assert.equal(req?.credentials, 'omit')
    assert.equal(req?.body, undefined)
    if (url.endsWith('rvc-models.json')) return Response.json({})
    if (url.endsWith('manifest.json')) return url.startsWith('https://raw.githubusercontent.com/') ?
      Response.json({ [key]: spec }) : new Response(null, { status: 404 })
    if (!present || url.startsWith(publicStatic)) return new Response(null, { status: 404 })
    return new Response(method === 'HEAD' ? null : bytes, {
      headers: { 'content-length': String(bytes.length), 'content-type': 'application/octet-stream' },
    })
  }
  try {
    const detail = await inspectDownload([key], defaultMirrors, {}, {})
    assert.deepEqual(detail, { keys: [key], bytes: 3, completeSize: true, paired: false })
    assert.ok(calls.some(c => c.method === 'HEAD' && c.url === publicStatic + 'models/fixture.bin'))
    assert.ok(!calls.some(c => c.method === 'GET' && c.url.endsWith('.bin')))
    let accepted = 0
    calls.length = 0
    await download([key], defaultMirrors, {}, {}, () => {}, async (_, blob, hash) => {
      assert.equal(hash, expected)
      assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes)
      accepted++
    })
    assert.equal(accepted, 1)
    const requested = calls.filter(c => c.method === 'GET' && c.url.endsWith('.bin'))
    assert.equal(requested[0].url, publicStatic + 'models/fixture.bin')
    assert.equal(requested.length, 2)
    present = false
    await assert.rejects(inspectDownload([key], defaultMirrors, {}, {}), /MODEL SOURCE NOT PUBLISHED/)
  } finally {
    globalThis.fetch = old
    Reflect.deleteProperty(globalThis, 'location')
  }
})

test('reads canonical ASCII PPRI and legacy on-disk headers without bypassing validation', async () => {
  const { codebook } = await import('../src/engine/pitch')
  const data = new ArrayBuffer(16 + 256 * 4)
  const h = new DataView(data)
  new Uint8Array(data).set(new TextEncoder().encode('PPRI'))
  h.setUint32(4, 1, true)
  h.setUint32(8, 1, true)
  h.setUint32(12, 256, true)
  h.setFloat32(16, 0.123, true)
  const canonical = codebook(data)
  h.setUint32(0, 0x50505249, true)
  const legacy = codebook(data)
  assert.deepEqual(legacy, canonical)
  h.setFloat32(16, NaN, true)
  assert.throws(() => codebook(data))
  assert.throws(() => codebook(new ArrayBuffer(2)), /PPRI/)
})

test('the relative-attention adapter leaves unknown Arona revisions untouched', async () => {
  const { contextModel } = await import('../src/engine/assets/relative-attention')
  const original = Uint8Array.of(12, 19, 51, 72)
  const out = await contextModel('arona.onnx', original.buffer)
  assert.equal(out.buffer, original.buffer)
  assert.deepEqual(out, original)
})
