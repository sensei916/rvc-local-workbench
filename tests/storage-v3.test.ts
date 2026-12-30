import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { zipSync } from 'fflate'
import { sha } from '../src/engine/assets/download'
import { wav } from '../src/engine/mix/wave'
import { effectProcessor, effects } from '../src/engine/mix/effects'
import { StreamMeter } from '../src/engine/mix/meters'
import { lufs, peak } from '../src/engine/dsp'
import { pack, importProject, exportProject } from '../src/projects/archive'
import { projectMembers } from '../src/projects/streamZip'
import {
  digest,
  studioDB,
  readHistory,
  save,
  lastSession,
  verifiedBlob,
  getSnapshots,
  journal,
  getProjects,
  loadTrack,
  persistTrack,
} from '../src/projects/store'
import { shaBlob } from '../src/projects/files'
import { decodeWave, ChunkedPCMStore } from '../src/projects/pcm'
import { migrateProjects } from '../src/projects/migrate'
import { takeLease, dropLease } from '../src/projects/ownership'
import { newProject, defaultsFX, addSource, change, revision } from '../src/timeline/model'
const source = () => ({
  rate: 48000,
  channels: [0, 1].map((k) =>
    Float32Array.from(
      { length: 288223 },
      (_, i) => 0.45 * Math.sin(i * 0.04 + k) + 0.061 * Math.sin(i * 0.72 + k),
    ),
  ),
})
test('RIFF uses bounded decode, all three bit depths, page integrity and cross-page excerpts', async () => {
  const t = source(),
    file = wav(t)
  Object.defineProperty(file, 'arrayBuffer', {
    value: () => {
      throw Error('full read')
    },
  })
  const s = await decodeWave(file, 'reader.wav')
  assert(s)
  assert.equal(s.id, await shaBlob(file))
  const handle = await ChunkedPCMStore.open(s)
  assert.deepEqual(
    (await handle.read(65532, 131078)).channels,
    t.channels.map((x) => x.slice(65532, 131078)),
  )
  for (const bits of [16, 24] as const) {
    const a = await handle.integer(bits)
    assert.equal(await shaBlob(a), await shaBlob(wav(t, bits)))
    const copy = await decodeWave(a, 'test')
    assert(copy)
    assert.ok(
      (await loadTrack(copy)).channels[1].every(
        (x, i) => Math.abs(x - t.channels[1][i]) < 2 / 2 ** (bits - 1),
      ),
    )
  }
  const d = await studioDB()
  const corrupt = new Blob([file.slice(0, -4), new Uint8Array(4)])
  await d.put('assets', corrupt, s.id)
  await assert.rejects((await ChunkedPCMStore.open(s)).read(s.length - 10, s.length), /SHA-256/)
  await d.put('assets', file.slice(), s.id)
  await assert.rejects(decodeWave(file.slice(0, -60), 'truncated'), /TRUNCATED/)
  await assert.rejects(
    decodeWave(new Blob([file.slice(0, 44), new Float32Array([NaN]), file.slice(48)]), 'NaN'),
    /FINITE/,
  )
})
test('an interrupted writer never commits a partial audio asset', async () => {
  const d = await studioDB(),
    before = await d.getAllKeys('index')
  async function* cut() {
    yield [new Float32Array(65536)]
    throw Error('simulated cancellation')
  }
  await assert.rejects(
    ChunkedPCMStore.write({ rate: 32000, length: 96000, channels: 1 }, 'cut', 'input', cut()),
    /cancellation/,
  )
  assert.deepEqual(await d.getAllKeys('index'), before)
})
test('V2 database, named snapshot and ZIP migrate to isolated copies only once', async () => {
  const t = source(),
    b = wav(t),
    id = await shaBlob(b)
  const p = newProject('legacy')
  addSource(p, {
    id,
    rate: 48000,
    channels: 2,
    kind: 'recording',
    created: Date.now(),
    length: t.channels[0].length,
    name: 'A',
  })
  const old: any = { project: { ...p, version: 2 } }
  delete old.project.markers
  delete old.project.master.ceiling
  const db = await openDB('vela-resonance-projects', 1, {
    upgrade(d) {
      for (const name of ['projects', 'checkpoints', 'assets', 'index', 'preferences'])
        d.createObjectStore(name)
    },
  })
  await db.put('projects', old, p.id)
  await db.put('preferences', p.id, 'current')
  await db.put('index', { size: b.size, storage: 'indexeddb', original: true, id }, id)
  await db.put('assets', b, id)
  await db.put(
    'checkpoints',
    { key: p.id + '/1', label: 'first', created: 1, session: old },
    p.id + '/1',
  )
  assert.deepEqual(await migrateProjects(), { copied: 1, issues: [] })
  assert.equal((await migrateProjects()).copied, 0)
  const s = await lastSession()
  assert(s)
  assert.equal(s.project.version, 3)
  assert.notEqual(s.project.id, p.id)
  assert.equal((await getSnapshots(s.project.id))[0].label, 'first')
  const zip = await pack([
    {
      name: 'project.json',
      blob: new Blob([
        JSON.stringify({ format: 'vela-project/2', digest: await digest(old), session: old }),
      ]),
    },
    { name: 'audio/' + id + '.wav', blob: b },
  ])
  const backup = await importProject(zip)
  assert.notEqual(backup.project.id, s.project.id)
  assert.equal(backup.project.migratedFrom, p.id)
  assert.equal(await shaBlob(await verifiedBlob(id)), id)
  assert.deepEqual(await db.get('projects', p.id), old)
  assert.equal(await shaBlob(await db.get('assets', id)), id)
  db.close()
})
test('V3 zip handles immutable slices and deflate, rejects bad digest without writing a session', async () => {
  const p = newProject('transfer')
  p.markers.push({ id: 'm', name: 'entry', at: 8000 })
  addSource(p, await persistTrack(source(), 'A'))
  const zip = await exportProject({ project: p })
  Object.defineProperty(zip, 'arrayBuffer', {
    value: () => {
      throw Error('full zip read')
    },
  })
  const entries = await projectMembers(zip)
  assert.equal(JSON.parse(await entries.get('project.json')!.text()).format, 'vela-project/3')
  const rec: Record<string, Uint8Array> = {}
  for (const [name, b] of entries) rec[name] = new Uint8Array(await b.arrayBuffer())
  const imported = await importProject(new Blob([zipSync(rec).slice()]))
  assert.equal(revision(imported.project), revision(p))
  assert.deepEqual(imported.project.markers, p.markers)
  const before = await getProjects()
  rec['project.json'] = new TextEncoder().encode(
    JSON.stringify({ format: 'vela-project/3', digest: 'bad', session: { project: p } }),
  )
  await assert.rejects(importProject(new Blob([zipSync(rec).slice()])), /DIGEST/)
  assert.deepEqual(await getProjects(), before)
})
test('project ownership, undo and journal persist atomically, independent editors cannot overwrite', async () => {
  const p = newProject('A'),
    key = 'project/' + p.id
  assert.equal(await takeLease(key, 'tabA'), true)
  assert.equal(await takeLease(key, 'tabB'), false)
  const q = change(p, (v) => {
    v.title = 'B'
  })
  await save({ project: q }, undefined, true, { back: [{ project: p }], forward: [] }, 'tabA')
  await assert.rejects(
    save(
      {
        project: change(q, (v) => {
          v.title = 'C'
        }),
      },
      'bad',
      true,
      undefined,
      'tabB',
    ),
    /OWNER/,
  )
  assert.equal((await lastSession())?.project.title, 'B')
  assert.equal((await journal(p.id))[0].session.project.title, 'B')
  assert.equal((await readHistory(p.id)).back[0].project.title, 'A')
  await dropLease(key, 'tabA')
  assert(await takeLease(key, 'tabB'))
  await dropLease(key, 'tabB')
})
test('linked gate, compressor, filters, room and delay carry state through irregular page boundaries', async () => {
  const t = source(),
    o = defaultsFX()
  o.on = ['lp', 'hp', 'eq', 'deess', 'compress', 'gate', 'delay', 'reverb', 'saturate']
  const target = effects(
    t.channels.map((x) => x.slice()),
    t.rate,
    o,
  )
  const chain = effectProcessor(t.rate, o),
    meter = new StreamMeter(t.rate, t.channels[0].length)
  for (let i = 0; i < t.channels[0].length; i += 32553) {
    const part = chain(t.channels.map((x) => x.slice(i, i + 32553)))
    assert.deepEqual(
      part,
      target.map((x) => x.slice(i, i + 32553)),
    )
    meter.push(part)
  }
  const m = meter.read()
  assert(Math.abs(m.lufs - lufs(target, t.rate)) < 1e-6)
  assert(Math.abs(m.truePeak - 20 * Math.log10(peak(target))) < 1e-6)
  assert.equal(await sha(await wav(t).arrayBuffer()), await shaBlob(wav(t)))
})

test('whole-file verification checks bounded blocks and reports exact aggregate byte positions', async () => {
  const pcm = await persistTrack(source(), 'Checksum fixture')
  const sizes: number[] = []
  const payload = await verifiedBlob(pcm.id, (current, total) => {
    assert.equal(total, 44 + pcm.length * pcm.channels * 4)
    assert(current > (sizes.at(-1) ?? 0) && current - (sizes.at(-1) ?? 0) <= 1048576)
    sizes.push(current)
  })
  assert.equal(sizes.length, 3)
  assert.equal(sizes.at(-1), payload.size)
  const { execute } = await import('../src/workers/execute')
  const reports: number[] = []
  const blobs = (await execute(
    { action: 'verify-waves', sources: [pcm, pcm] },
    (stage, fraction, _detail, bytes, total) => {
      assert.equal(stage, 'verify')
      assert.equal(total, payload.size * 2)
      assert.equal(fraction, bytes! / total!)
      reports.push(bytes!)
    },
  )) as Blob[]
  assert.equal(blobs.length, 2)
  assert.equal(await shaBlob(blobs[1]), pcm.id)
  assert.equal(reports.at(-1), payload.size * 2)
  assert(reports.includes(payload.size))
  await assert.rejects(
    execute({ action: 'verify-waves', sources: [{ ...pcm, length: pcm.length - 1 }] }, () => {}),
    /ASSET LENGTH/,
  )
  await assert.rejects(
    verifiedBlob(pcm.id, () => {
      throw new DOMException('Cancelled', 'AbortError')
    }),
    { name: 'AbortError' },
  )
  assert.equal((await verifiedBlob(pcm.id)).size, payload.size)
})
