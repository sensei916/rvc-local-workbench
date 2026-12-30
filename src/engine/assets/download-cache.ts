import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

import { storeBinary, restoreBinary, type Binary } from '../../projects/binary'

interface DownloadCache extends DBSchema {
  pieces: { key: string; value: Binary }
  metadata: { key: string; value: { size: number; time: number } }
  cooldown: { key: string; value: number }
}

let connection: Promise<IDBPDatabase<DownloadCache>> | undefined
const ttl = 24 * 60 * 60 * 1000
const cap = 256 * 1024 * 1024

async function cache() {
  return (connection ??= openDB<DownloadCache>('vela-aurora-download-staging-v3', 1, {
    upgrade(db) {
      db.createObjectStore('pieces')
      db.createObjectStore('metadata')
      db.createObjectStore('cooldown')
    },
    terminated() {
      connection = undefined
    },
  }).catch((e) => {
    connection = undefined
    throw e
  }))
}

// Optional recovery storage, separate from the cache of verified complete models.
// Staging keys include both the whole-file pin and the expected chunk digest.
export async function readDownloadPart(key: string) {
  try {
    const db = await cache()
    const tx = db.transaction(['pieces', 'metadata'])
    const part = restoreBinary(await tx.objectStore('pieces').get(key))
    const meta = await tx.objectStore('metadata').get(key)
    await tx.done
    return meta && Date.now() - meta.time < ttl && part instanceof Blob && part.size === meta.size
      ? part
      : undefined
  } catch {
    return undefined
  }
}

type StagedPart = { key: string; data: Blob }
export async function existingDownloadPartKeys() {
  try {
    return new Set(await (await cache()).getAllKeys('metadata'))
  } catch {
    return new Set<string>()
  }
}

export async function keepDownloadParts(items: StagedPart[]) {
  // Never copy unbounded custom blobs into staging. A batch overlaps network
  // transfers; only completed transactions survive a hard worker cancellation.
  items = items.filter(({ data }) => data.size <= 32 * 1024 * 1024)
  if (!items.length) return
  try {
    const db = await cache()
    const batch = await Promise.all(
      items.map(async ({ key, data }) => ({ key, data: await storeBinary(data) })),
    )
    const tx = db.transaction(['pieces', 'metadata'], 'readwrite')
    const meta = tx.objectStore('metadata'),
      pieces = tx.objectStore('pieces')
    const now = Date.now(),
      incoming = new Set(items.map((x) => x.key))
    let total = items.reduce((n, x) => n + x.data.size, 0)
    const [keys, entries] = await Promise.all([meta.getAllKeys(), meta.getAll()])
    const removals: string[] = []
    const rows: { key: string; size: number; time: number }[] = []
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i],
        record = entries[i]
      if (incoming.has(key)) continue
      if (now - record.time >= ttl) removals.push(key)
      else {
        rows.push({ key, ...record })
        total += record.size
      }
    }
    rows.sort((a, b) => a.time - b.time)
    for (const row of rows) {
      if (total <= cap) break
      removals.push(row.key)
      total -= row.size
    }
    await Promise.all([
      ...removals.flatMap((key) => [meta.delete(key), pieces.delete(key)]),
      ...batch.flatMap(({ key, data }) => [
        meta.put({ size: data.size, time: now }, key),
        pieces.put(data, key),
      ]),
      tx.done,
    ])
  } catch {
    /* Quota, privacy mode, or unavailable storage: download still works. */
  }
}

export async function forgetDownloadParts(keys: string[]) {
  if (!keys.length) return
  try {
    const tx = (await cache()).transaction(['pieces', 'metadata'], 'readwrite')
    await Promise.all([
      ...keys.flatMap((key) => [
        tx.objectStore('metadata').delete(key),
        tx.objectStore('pieces').delete(key),
      ]),
      tx.done,
    ])
  } catch {
    /* Best effort. Readers still check age, size and digest. */
  }
}

export async function clearDownloadParts() {
  try {
    const tx = (await cache()).transaction(['pieces', 'metadata'], 'readwrite')
    await Promise.all([
      tx.objectStore('pieces').clear(),
      tx.objectStore('metadata').clear(),
      tx.done,
    ])
  } catch {
    /* No staging DB in restricted contexts. */
  }
}

export async function getDownloadCooldown(origin: string) {
  try {
    return (await (await cache()).get('cooldown', origin)) ?? 0
  } catch {
    return 0
  }
}

export async function saveDownloadCooldown(origin: string, until: number) {
  try {
    const tx = (await cache()).transaction('cooldown', 'readwrite')
    const later = Math.max((await tx.store.get(origin)) ?? 0, until)
    await Promise.all([tx.store.put(later, origin), tx.done])
  } catch {
    /* The active job still honors the server's limit. */
  }
}
