import { openDB } from 'idb'
import { download, sha } from '../assets/download'
import { events, run, type Task } from '../runtime/worker'
import type { DownloadConsent, Voice } from '../../contracts/engine'
import { storeBinary, restoreBinary } from '../../projects/binary'
import catalog from './catalog.json'

type Profile = keyof typeof catalog
export function isPalette(id: string): id is Profile {
  return Object.hasOwn(catalog, id)
}
export const names = {
  'aurora-lumen': ['流光', 'Lumen'],
  'aurora-amber': ['琥珀', 'Amber'],
} as const
export const definition = (id: string) => {
  if (!isPalette(id)) throw Error('AFM ID')
  return catalog[id]
}
export const profileIds = Object.keys(catalog) as Profile[]
export type Receipt = {
  hash: string
  blob: Blob
  verified: number
  trial: { frames: number; delta: number; rms: number }
  algorithm: string
}
const version = 'afm-1/ola-v1/f32'
let connection: ReturnType<typeof openDB> | undefined
const db = () =>
  (connection ??= openDB('vela-aurora-palettes-v3', 1, {
    upgrade(d) {
      d.createObjectStore('installed')
      d.createObjectStore('pending')
    },
    terminated() {
      connection = undefined
    },
  }).catch((e) => {
    connection = undefined
    throw e
  }))
export async function checkedReceipt(id: string): Promise<Receipt | undefined> {
  const spec = definition(id),
    stored = await (await db()).get('installed', id),
    blob = restoreBinary(stored?.blob)
  const receipt: Receipt | undefined = blob ? { ...stored, blob } : undefined
  if (
    !receipt ||
    receipt.algorithm !== version ||
    receipt.hash !== spec.hash ||
    receipt.trial?.frames !== 38400 ||
    receipt.blob.size !== spec.bytes
  )
    return
  if ((await sha(await receipt.blob.arrayBuffer())) !== spec.hash) return
  return receipt
}
export async function requirePalette(id: string) {
  const found = await checkedReceipt(id)
  if (!found) throw Error('AFM NOT INSTALLED · ' + id)
  return found
}
export async function listPalettes(): Promise<Voice[]> {
  const d = await db()
  return Promise.all(
    profileIds.map(async (id) => {
      const def = catalog[id],
        receipt = await checkedReceipt(id),
        pending = await d.get('pending', id)
      const ok = !!receipt
      return {
        id,
        zh: names[id][0],
        en: names[id][1],
        group: 'Aurora',
        rate: 48000,
        index: 0,
        encoder: 'AFM1 · 64→96→96→64',
        center: 0,
        noise: 0,
        hash: def.hash,
        retrieval: '',
        cached: ok,
        status: {
          history: false,
          missing: false,
          ready: ok,
          installed: ok,
          verified: ok,
          downloadable: !ok,
          reason: pending?.hash === def.hash ? 'resume' : '',
          revision: version + '/' + def.hash,
          rights: 'original' as const,
          reviewed: false,
        },
      }
    }),
  )
}
export function palettePlan(id: string): DownloadConsent {
  const s = definition(id)
  return {
    bytes: s.bytes,
    completeSize: true,
    cachedBytes: 0,
    paired: false,
    keys: [s.key],
    sources: [new URL('./palettes/', document.baseURI).href],
    licenses: [
      'Aurora AFM1 · 本项目数学合成训练，供本机干声音色处理。无角色声源、无外部模型。 / Original synthetic training data. Local dry vocal processing.',
    ],
  }
}
async function verify(id: string, blob: Blob, task: Task) {
  const def = definition(id)
  if (blob.size !== def.bytes || (await sha(await blob.arrayBuffer())) !== def.hash)
    throw Error('AFM SHA-256 · ' + id)
  task.signal?.throwIfAborted()
  const emit = events(task)
  emit('trial', 0, 'AFM1 · 48 kHz', def.bytes, def.bytes)
  const trial = await run<Receipt['trial']>(
    { kind: 'studio', action: 'verify-tone', id, blob },
    (phase, fraction, detail) => emit('trial', fraction, detail ?? phase, def.bytes, def.bytes),
    task.signal,
  )
  const stored = await storeBinary(blob)
  task.signal?.throwIfAborted()
  const tx = (await db()).transaction(['installed', 'pending'], 'readwrite')
  const stop = () => {
    try {
      tx.abort()
    } catch {
      /* transaction finished */
    }
  }
  task.signal?.addEventListener('abort', stop, { once: true })
  try {
    const receipt: Receipt = {
      algorithm: version,
      blob,
      hash: def.hash,
      verified: Date.now(),
      trial,
    }
    await Promise.all([
      tx.objectStore('installed').put({ ...receipt, blob: stored }, id),
      tx.objectStore('pending').delete(id),
      tx.done,
    ])
    emit('done', 1, id, def.bytes, def.bytes)
    return receipt
  } finally {
    task.signal?.removeEventListener('abort', stop)
  }
}
async function fetchPalette(id: string, approved: string[], task: Task) {
  const spec = definition(id),
    emit = events(task)
  const ready = await checkedReceipt(id)
  if (ready) {
    emit('done', 1, 'cache · ' + id)
    return ready
  }
  if (!approved.includes(spec.key)) throw Error('MODEL DOWNLOAD NOT APPROVED')
  const d = await db()
  await d.put('pending', { hash: spec.hash, at: Date.now() }, id)
  let receipt: Receipt | undefined
  await download(
    [spec.key],
    palettePlan(id).sources!,
    { [spec.key]: spec.hash },
    { allowedKeys: approved, signal: task.signal, parallel: 3 },
    (f, key, n, t) => {
      if (!receipt) emit('download', f, key, n, t || spec.bytes)
    },
    async (_key, blob, hash) => {
      if (hash !== spec.hash) throw Error('AFM PIN')
      receipt = await verify(id, blob, task)
    },
  )
  if (!receipt) throw Error('AFM INCOMPLETE')
  return receipt
}
const pending = new Map<string, Promise<Receipt>>()
export async function installPalette(id: string, approved: string[], task: Task = {}) {
  const spec = definition(id)
  if (!approved.includes(spec.key)) throw Error('MODEL DOWNLOAD NOT APPROVED')
  task.signal?.throwIfAborted()
  const existing = pending.get(spec.hash)
  if (existing) return existing
  const locks = globalThis.navigator?.locks
  const action = () => fetchPalette(id, approved, task)
  const job = Promise.resolve(
    locks
      ? locks.request(
          'vela/aurora/install/' + spec.hash,
          task.signal ? { signal: task.signal } : {},
          action,
        )
      : action(),
  )
  pending.set(spec.hash, job)
  try {
    return await job
  } finally {
    pending.delete(spec.hash)
  }
}
export async function installLocalPalette(file: Blob, opts: Task) {
  if (file.size !== 87072) throw Error('AFM LENGTH')
  const hash = await sha(await file.arrayBuffer()),
    id = profileIds.find((x) => catalog[x].hash === hash)
  if (!id) throw Error('AFM SHA-256')
  await verify(id, file, opts)
  return { id }
}
export async function removePalette(id?: string) {
  if (id) definition(id)
  const tx = (await db()).transaction(['installed', 'pending'], 'readwrite')
  for (const name of ['installed', 'pending']) {
    const store = tx.objectStore(name)
    if (id) await store.delete(id)
    else await store.clear()
  }
  await tx.done
}
