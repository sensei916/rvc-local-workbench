import { storeBinary, restoreBinary } from '../../projects/binary'
import { isolated } from '../../projects/database'
import type { Controls } from '../pitch'
import { sample } from './download'
import { cacheInfo, voices } from '../store'
import type { Segment } from '../audio'
type RecordEntry = {
  id: string
  created: number
  modelIds: string[]
  params: Record<string, Controls>
  mode: string
  segments: Segment[]
  audio: Blob
}
const db = isolated('vela-aurora-library-v3', 'vela-studio-preview-library', (d) => {
  d.createObjectStore('renders', { keyPath: 'id' }).createIndex('created', 'created')
  d.createObjectStore('previews')
  d.createObjectStore('collections')
})
export async function remember(entry: Omit<RecordEntry, 'id' | 'created'>, signal?: AbortSignal) {
  const d = await db()
  signal?.throwIfAborted()
  const audio = await storeBinary(entry.audio)
  signal?.throwIfAborted()
  const tx = d.transaction('renders', 'readwrite')
  const id = crypto.randomUUID()
  const stop = () => tx.abort()
  signal?.addEventListener('abort', stop, { once: true })
  try {
    await tx.store.put({ ...entry, audio, id, created: Date.now() })
    const keys = await tx.store.index('created').getAllKeys()
    for (const k of keys.slice(0, -10)) await tx.store.delete(k)
    await tx.done
    return id
  } catch (e) {
    await tx.done.catch(() => {})
    throw e
  } finally {
    signal?.removeEventListener('abort', stop)
  }
}
export const getHistory = async () =>
  ((await (await db()).getAllFromIndex('renders', 'created')) as RecordEntry[])
    .reverse()
    .map((entry) => {
      const audio = restoreBinary(entry.audio)
      if (!audio) throw Error('ASSET INCOMPLETE')
      return { ...entry, audio }
    })
export const clearHistory = async () => (await db()).clear('renders')
export const clearPreviews = async () => (await db()).clear('previews')
export async function setCollection(name: string, ids: string[] | null) {
  const key = name.trim()
  if (!key || key.length > 80) throw Error('COLLECTION')
  const d = await db()
  if (ids === null) return d.delete('collections', key)
  await d.put('collections', [...new Set(ids)], key)
}
export async function getCollections() {
  const tx = (await db()).transaction('collections')
  const [names, lists] = await Promise.all([tx.store.getAllKeys(), tx.store.getAll()])
  return names.map((name, i) => ({
    name: String(name),
    ids: lists[i] as string[],
  }))
}
export async function listVoices({ query = '', group = '', collection = '' } = {}) {
  const { custom, items } = await cacheInfo()
  const chosen = collection
    ? new Set((await getCollections()).find((c) => c.name === collection)?.ids ?? [])
    : null
  const keys = new Set(items.map((x) => x.key))
  return [...voices, ...custom]
    .filter(
      (v) =>
        (!group || v.group === group) &&
        (!chosen || chosen.has(v.id)) &&
        [v.id, v.zh, v.en, v.group].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
    )
    .map((v) => ({
      ...v,
      cached: keys.has(v.id + '.onnx') && keys.has(v.id + '/retrieval.bin'),
    }))
}
export async function savePreview(id: string, clip: Blob, signal?: AbortSignal) {
  const d = await db()
  signal?.throwIfAborted()
  await d.put('previews', await storeBinary(clip), 'local:' + id)
}
export async function preview(id: string, mirrors: string[], signal?: AbortSignal) {
  const d = await db(),
    key = JSON.stringify([id, mirrors])
  signal?.throwIfAborted()
  const saved = (await d.get('previews', 'local:' + id)) ?? (await d.get('previews', key))
  const clip = restoreBinary(saved)
  if (clip) return clip
  const data = await sample(mirrors, id, signal)
  const buffer = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(
    await data.arrayBuffer(),
  )
  if (Math.abs(buffer.duration - 3) > 0.05) throw Error('PREVIEW_DURATION')
  signal?.throwIfAborted()
  await d.put('previews', await storeBinary(data), key)
  return data
}
