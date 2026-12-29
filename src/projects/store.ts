import { openDB } from 'idb'
import { sha } from '../engine/assets/download'
import { wav, readNative } from '../engine/mix/wave'
import type { Track } from '../engine/dsp'
import { validSource, validateProject, uid, type Session, type Source } from '../timeline/model'
let connection: ReturnType<typeof openDB> | undefined
export const studioDB = () =>
  (connection ??= openDB('vela-resonance-projects', 1, {
    upgrade(d) {
      for (const name of [
        'projects',
        'checkpoints',
        'assets',
        'index',
        'cache',
        'cacheIndex',
        'jobs',
        'preferences',
      ])
        d.createObjectStore(name)
    },
    terminated() {
      connection = undefined
    },
  }))
export const hashText = (s: string) => sha(new TextEncoder().encode(s).buffer)
function stable(o: unknown): unknown {
  if (Array.isArray(o)) return o.map(stable)
  if (o !== null && typeof o === 'object') {
    if (ArrayBuffer.isView(o)) throw Error('Use content fingerprints for typed data')
    return Object.fromEntries(
      Object.entries(o)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, stable(v)]),
    )
  }
  if (typeof o === 'number' && !Number.isFinite(o)) throw Error('INVALID KEY')
  return o
}
export function digest(o: unknown) {
  return hashText(JSON.stringify(stable(o)))
}
export async function signalHash(t: Track) {
  const channels = []
  for (const a of t.channels)
    channels.push(
      await sha(
        a.byteOffset === 0 &&
          a.buffer instanceof ArrayBuffer &&
          a.buffer.byteLength === a.byteLength
          ? a.buffer
          : a.slice().buffer,
      ),
    )
  return digest([t.rate, channels, t.channels[0].length])
}
export type Slot = {
  id: string
  size: number
  storage: 'opfs' | 'indexeddb'
  created: number
  original: boolean
}
async function dir() {
  const root = await navigator.storage.getDirectory()
  return root.getDirectoryHandle('vela-resonance-v2', { create: true })
}
async function opfs(id: string, create = false) {
  if (!/^[0-9a-f]{64}$/.test(id)) throw Error('ASSET NAME')
  return (await dir()).getFileHandle(id + '.wav', { create })
}
export async function exists(s: Source) {
  return !!(await (await studioDB()).getKey('index', s.id))
}
export async function writeBlob(blob: Blob, id: string, original: boolean) {
  if (!/^[0-9a-f]{64}$/.test(id)) throw Error('ASSET ID')
  const d = await studioDB()
  const prev: Slot = await d.get('index', id)
  if (prev && prev.size === blob.size) {
    if (original && !prev.original) await d.put('index', { ...prev, original: true }, id)
    try {
      await verifiedBlob(id)
      return
    } catch {
      /* a verified re-import can repair this slot */
    }
  }
  let storage: Slot['storage'] = 'indexeddb'
  if (
    blob.size >= 4 * 1024 * 1024 &&
    typeof globalThis.navigator?.storage?.getDirectory === 'function'
  ) {
    try {
      const h = await opfs(id, true),
        stream = await h.createWritable()
      await blob.stream().pipeTo(stream)
      if ((await h.getFile()).size !== blob.size) throw Error('OPFS LENGTH')
      storage = 'opfs'
    } catch {
      storage = 'indexeddb'
    }
  }
  const tx = d.transaction(['index', 'assets'], 'readwrite')
  if (storage === 'indexeddb') await tx.objectStore('assets').put(blob, id)
  await tx
    .objectStore('index')
    .put(
      { id, size: blob.size, created: Date.now(), storage, original: original || !!prev?.original },
      id,
    )
  await tx.done
}
export async function persistTrack(
  t: Track,
  name: string,
  kind: Source['kind'] = 'input',
): Promise<Source> {
  const blob = wav(t)
  const id = await sha(await blob.arrayBuffer())
  const source: Source = {
    id,
    name: name.replace(/[\x00-\x1f]/g, ' ').slice(0, 200),
    length: t.channels[0].length,
    rate: t.rate,
    channels: t.channels.length,
    kind,
    created: Date.now(),
  }
  validSource(source)
  await writeBlob(blob, id, ['input', 'recording', 'signal', 'tts'].includes(kind))
  return source
}
export async function loadBlob(id: string) {
  const d = await studioDB(),
    ref: Slot | undefined = await d.get('index', id)
  if (!ref) throw Error('ASSET MISSING · ' + id.slice(0, 8))
  const blob: Blob =
    ref.storage === 'opfs' ? await (await opfs(id)).getFile() : await d.get('assets', id)
  if (!blob || blob.size !== ref.size) throw Error('ASSET INCOMPLETE')
  return blob
}
// Never offer a same-length but damaged cached mix to an export or cache hit.
export async function verifiedBlob(id: string) {
  const file = await loadBlob(id)
  if ((await sha(await file.arrayBuffer())) !== id) throw Error('ASSET SHA-256')
  return file
}
export async function loadTrack(s: Source) {
  validSource(s)
  const data = await (await loadBlob(s.id)).arrayBuffer()
  if ((await sha(data)) !== s.id) throw Error('ASSET SHA-256')
  const t = readNative(data)
  if (t.rate !== s.rate || t.channels.length !== s.channels || t.channels[0].length !== s.length)
    throw Error('ASSET FORMAT')
  return t
}
export function sourcesOf(session: Session) {
  const all = [...session.project.sources]
  if (session.bounce) {
    const b = session.bounce
    all.push(b.master, ...b.stems)
    for (const r of b.raw) {
      all.push(r.vocal)
      if (r.backing) all.push(r.backing)
    }
  }
  return [...new Map(all.map((s) => [s.id, s])).values()]
}
export function validateSession(s: Session) {
  validateProject(s.project)
  const b = s.bounce
  if (b) {
    if (
      !b.master ||
      !Array.isArray(b.raw) ||
      !Array.isArray(b.stems) ||
      b.raw.length > 4096 ||
      b.stems.length > 128 ||
      !b.meter ||
      typeof b.projectKey !== 'string' ||
      !Number.isFinite(b.seconds) ||
      !Number.isFinite(b.cached) ||
      !Number.isFinite(b.created)
    )
      throw Error('PROJECT OUTPUT')
    for (const x of [b.meter.peak, b.meter.truePeak, b.meter.clips, b.meter.lufs])
      if (!Number.isFinite(x)) throw Error('PROJECT METER')
    if (
      !Array.isArray(b.meter.spectrum) ||
      b.meter.spectrum.length > 128 ||
      !b.meter.spectrum.every(Number.isFinite)
    )
      throw Error('PROJECT METER')
    for (const r of b.raw) {
      if (
        typeof r.key !== 'string' ||
        typeof r.voice !== 'string' ||
        typeof r.revision !== 'string' ||
        !r.parameters ||
        typeof r.parameters !== 'object'
      )
        throw Error('PROJECT RENDER')
      validSource(r.vocal)
      if (r.backing) validSource(r.backing)
    }
    validSource(b.master)
    b.stems.forEach(validSource)
  }
  return s
}
export type Snapshot = { key: string; created: number; label: string; session: Session }
export async function save(session: Session, mark?: string, current = true) {
  validateSession(session)
  const d = await studioDB(),
    p = session.project
  const tx = d.transaction(['projects', 'preferences', 'checkpoints'], 'readwrite')
  const old: Session | undefined = await tx.objectStore('projects').get(p.id)
  if (!old || old.project.updated <= p.updated) {
    await tx.objectStore('projects').put(session, p.id)
    if (current) await tx.objectStore('preferences').put(p.id, 'current')
  }
  if (mark) {
    const key = p.id + '/' + Date.now() + '/' + uid()
    const store = tx.objectStore('checkpoints')
    await store.put({ key, created: Date.now(), label: mark, session }, key)
    const keys = await store.getAllKeys(IDBKeyRange.bound(p.id + '/', p.id + '/\uffff'))
    for (const old of keys.slice(0, -20)) await store.delete(old)
  }
  await tx.done
  return p.id
}
export async function getProjects(): Promise<Session[]> {
  const d = await studioDB()
  return ((await d.getAll('projects')) as Session[]).sort(
    (a, b) => b.project.updated - a.project.updated,
  )
}
export async function getSnapshots(id: string): Promise<Snapshot[]> {
  const d = await studioDB()
  return (await d.getAll('checkpoints', IDBKeyRange.bound(id + '/', id + '/\uffff'))).reverse()
}
export async function lastSession(): Promise<Session | undefined> {
  const d = await studioDB(),
    id = await d.get('preferences', 'current')
  if (id) {
    const s = await d.get('projects', id)
    if (s) return validateSession(s)
  }
}
export async function archiveProject(id: string) {
  const d = await studioDB()
  const s = await d.get('projects', id)
  if (!s) return
  const tx = d.transaction(['projects', 'checkpoints', 'preferences'], 'readwrite')
  await tx.objectStore('preferences').put(s, 'archive/' + id)
  await tx.objectStore('projects').delete(id)
  if ((await tx.objectStore('preferences').get('current')) === id)
    await tx.objectStore('preferences').delete('current')
  await tx.done
}
export async function archived(): Promise<Session[]> {
  return await (
    await studioDB()
  ).getAll('preferences', IDBKeyRange.bound('archive/', 'archive/\uffff'))
}
export async function unarchive(s: Session) {
  await save(s)
  await (await studioDB()).delete('preferences', 'archive/' + s.project.id)
}
export async function storageInfo() {
  const d = await studioDB()
  const [slots, features, quota] = await Promise.all([
    d.getAll('index') as Promise<Slot[]>,
    d.getAll('cacheIndex') as Promise<MemoMeta[]>,
    navigator.storage?.estimate?.().catch(() => undefined),
  ])
  const size = (arr: { size: number }[]) => arr.reduce((n, e) => n + e.size, 0)
  return {
    original: size(slots.filter((s) => s.original)),
    audio: size(slots),
    opfs: size(slots.filter((s) => s.storage === 'opfs')),
    features: size(features),
    quota: quota?.quota,
    usage: quota?.usage,
  }
}
type MemoMeta = { key: string; size: number; time: number }
export async function cacheGet<T>(key: string): Promise<T | undefined> {
  try {
    const d = await studioDB(),
      tx = d.transaction(['cache', 'cacheIndex'], 'readwrite')
    const meta: MemoMeta | undefined = await tx.objectStore('cacheIndex').get(key)
    if (!meta) return
    const val = await tx.objectStore('cache').get(key)
    if (Date.now() - meta.time > 30000)
      await tx.objectStore('cacheIndex').put({ ...meta, time: Date.now() }, key)
    await tx.done
    return val
  } catch {
    return
  }
}
export async function cachePut(key: string, value: unknown, size: number) {
  try {
    const capacity =
      ((globalThis.navigator as Navigator & { deviceMemory?: number })?.deviceMemory ?? 4) < 4
        ? 64 * 1024 * 1024
        : 256 * 1024 * 1024
    if (!Number.isFinite(size) || size <= 0 || size > capacity / 2) return
    const tx = (await studioDB()).transaction(['cache', 'cacheIndex'], 'readwrite')
    const index = tx.objectStore('cacheIndex'),
      data = tx.objectStore('cache')
    const entries = ((await index.getAll()) as MemoMeta[])
      .filter((s) => s.key !== key)
      .sort((a, b) => a.time - b.time)
    let bytes = entries.reduce((n, e) => n + e.size, size)
    for (const s of entries) {
      if (bytes <= capacity) break
      await index.delete(s.key)
      await data.delete(s.key)
      bytes -= s.size
    }
    await data.put(value, key)
    await index.put({ key, time: Date.now(), size }, key)
    await tx.done
  } catch {
    /* Optional intermediates must never make a successful render fail. */
  }
}
export async function clearFeatures() {
  const tx = (await studioDB()).transaction(['cache', 'cacheIndex'], 'readwrite')
  await tx.objectStore('cache').clear()
  await tx.objectStore('cacheIndex').clear()
  await tx.done
}
export async function eraseDerived() {
  // Keep all originals, active or archived renders, jobs and rollback points.
  const d = await studioDB()
  const sessions = [
    ...(await getProjects()),
    ...(await archived()),
    ...((await d.getAll('checkpoints')) as Snapshot[]).map((r) => r.session),
  ]
  const tasks = await d.getAll('jobs')
  for (const j of tasks) if (j.project) sessions.push({ project: j.project, bounce: j.result })
  const keep = new Set(sessions.flatMap((s) => sourcesOf(s).map((v) => v.id)))
  const before = Date.now() - 60 * 60 * 1000
  for (const x of (await d.getAll('index')) as Slot[]) {
    if (x.original || keep.has(x.id) || x.created > before) continue
    if (x.storage === 'opfs') await (await dir()).removeEntry(x.id + '.wav').catch(() => {})
    const tx = d.transaction(['assets', 'index'], 'readwrite')
    await tx.objectStore('assets').delete(x.id)
    await tx.objectStore('index').delete(x.id)
    await tx.done
  }
}
