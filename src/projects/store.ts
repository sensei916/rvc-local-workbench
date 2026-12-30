import { sha } from '../engine/assets/download'
import { dir, shaView, cleanOrphans, type Slot } from './files'
export { writeBlob, loadBlob, verifiedBlob, exists, type Slot } from './files'
export { persistTrack, loadTrack } from './pcm'
import type { Track } from '../engine/dsp'
import { validSource, validateProject, uid, type Session, type Source } from '../timeline/model'
import { studioDB } from './database'
export { studioDB } from './database'
import { tabOwner } from './ownership'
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
  for (const a of t.channels) channels.push(await shaView(a))
  return digest([t.rate, channels, t.channels[0].length])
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
  const seen = new Map<string, Source>()
  for (const s of all) {
    const before = seen.get(s.id)
    if (
      before &&
      (before.rate !== s.rate || before.length !== s.length || before.channels !== s.channels)
    )
      throw Error('ASSET METADATA CONFLICT')
    if (!before) seen.set(s.id, s)
  }
  return [...seen.values()]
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
        (r.provider !== undefined && (typeof r.provider !== 'string' || r.provider.length > 96)) ||
        !r.parameters ||
        typeof r.parameters !== 'object'
      )
        throw Error('PROJECT RENDER')
      validSource(r.vocal)
      if (r.backing) validSource(r.backing)
    }
    validSource(b.master)
    b.stems.forEach(validSource)
    sourcesOf(s)
  }
  return s
}
export type Snapshot = { key: string; created: number; label: string; session: Session }
export type History = { back: Session[]; forward: Session[] }
type Journal = { revision: number; at: number; action: string; session: Session }
export async function readHistory(id: string): Promise<History> {
  const h = await (await studioDB()).get('history', id)
  const clean = (list: Session[]) =>
    Array.isArray(list)
      ? list
          .filter((s) => {
            try {
              return validateSession(s).project.id === id
            } catch {
              return false
            }
          })
          .slice(-24)
      : []
  return { back: clean(h?.back), forward: clean(h?.forward) }
}
export async function journal(id: string): Promise<Journal[]> {
  return (
    await (await studioDB()).getAll('events', IDBKeyRange.bound(id + '/', id + '/\uffff'))
  ).reverse()
}
export async function save(
  session: Session,
  mark?: string,
  current = true,
  memory?: History,
  owner?: string,
) {
  validateSession(session)
  const d = await studioDB(),
    p = session.project
  const tx = d.transaction(
    ['projects', 'preferences', 'checkpoints', 'history', 'events', 'leases'],
    'readwrite',
  )
  const who = await tx.objectStore('leases').get('project/' + p.id)
  if (owner && who?.owner !== owner) throw Error('PROJECT OWNER')
  const old: Session | undefined = await tx.objectStore('projects').get(p.id)
  const hidden = !old && (await tx.objectStore('preferences').getKey('archive/' + p.id))
  if (hidden && current) throw Error('PROJECT ARCHIVED')
  if (current && old && old.project.updated > p.updated) throw Error('PROJECT STALE')
  if (
    !hidden &&
    (!old || old.project.updated <= p.updated) &&
    (!who || who.owner === (owner ?? tabOwner()) || who.expires < Date.now())
  ) {
    if (memory) {
      const compact = (stack: Session[]) => {
        let n = 0
        return stack
          .slice(-24)
          .reverse()
          .filter((s) => s.project.id === p.id && (n += JSON.stringify(s).length) < 2_000_000)
          .reverse()
      }
      await tx
        .objectStore('history')
        .put({ back: compact(memory.back), forward: compact(memory.forward) }, p.id)
    }
    const events = tx.objectStore('events')
    const prefix = p.id + '/'
    const log = {
      revision: p.updated,
      at: Date.now(),
      action: mark || (current ? 'edit' : 'render'),
      session,
    }
    await events.put(log, prefix + String(p.updated).padStart(16, '0'))
    const eventKeys = await events.getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff'))
    for (const expired of eventKeys.slice(0, -16)) await events.delete(expired)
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
  return ((await d.getAll('projects')) as Session[])
    .filter((s) => {
      try {
        validateSession(s)
        return true
      } catch {
        return false
      }
    })
    .sort((a, b) => b.project.updated - a.project.updated)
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
    if (s) {
      try {
        return validateSession(s)
      } catch {
        for (const mark of [...(await journal(id)), ...(await getSnapshots(id))]) {
          try {
            const snap = validateSession(mark.session)
            return { ...snap, project: { ...snap.project, id: uid(), updated: Date.now() } }
          } catch {
            /* retain damaged data for manual recovery */
          }
        }
        throw Error('PROJECT RECOVERY REQUIRED')
      }
    }
  }
}
export async function archiveProject(id: string) {
  const d = await studioDB()
  const tx = d.transaction(['projects', 'checkpoints', 'preferences', 'leases'], 'readwrite')
  const lease = await tx.objectStore('leases').get('project/' + id)
  if (lease && lease.owner !== tabOwner() && lease.expires > Date.now())
    throw Error('PROJECT OWNER')
  const s = await tx.objectStore('projects').get(id)
  if (!s) return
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
  const d = await studioDB()
  const tx = d.transaction(['projects', 'preferences'], 'readwrite')
  const id = s.project.id,
    pref = tx.objectStore('preferences')
  const stored = await pref.get('archive/' + id)
  if (!stored || (await tx.objectStore('projects').getKey(id)))
    throw Error('PROJECT ARCHIVE CHANGED')
  await tx.objectStore('projects').put(validateSession(stored), id)
  await pref.put(id, 'current')
  await pref.delete('archive/' + id)
  await tx.done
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
  for (const h of await d.getAll('history')) sessions.push(...h.back, ...h.forward)
  for (const log of await d.getAll('events')) sessions.push(log.session)
  const tasks = await d.getAll('jobs')
  for (const j of tasks) if (j.project) sessions.push({ project: j.project, bounce: j.result })
  const keep = new Set(sessions.flatMap((s) => sourcesOf(s).map((v) => v.id)))
  const before = Date.now() - 60 * 60 * 1000
  for (const x of (await d.getAll('index')) as Slot[]) {
    if (x.original || keep.has(x.id) || x.created > before) continue
    if (x.storage === 'opfs' && x.file) await (await dir()).removeEntry(x.file).catch(() => {})
    const tx = d.transaction(['assets', 'index'], 'readwrite')
    await tx.objectStore('assets').delete(x.id)
    await tx.objectStore('index').delete(x.id)
    await tx.done
  }
  await cleanOrphans().catch(() => {})
}
