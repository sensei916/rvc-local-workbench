import { openDB, type IDBPDatabase } from 'idb'
export const dbName = 'vela-aurora-projects-v3'
let connection: ReturnType<typeof openDB> | undefined
export const studioDB = () =>
  (connection ??= openDB(dbName, 1, {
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
        'history',
        'events',
        'leases',
        'scratch',
        'meters',
      ])
        d.createObjectStore(name)
    },
    terminated() {
      connection = undefined
    },
  }).catch((e) => {
    connection = undefined
    throw e
  }))

// No create-on-read side effects on an installation that never used Resonance.
export async function prior(name: string): Promise<IDBPDatabase | undefined> {
  if (indexedDB.databases) {
    const list = await indexedDB.databases().catch(() => undefined)
    if (list && !list.some((v) => v.name === name)) return
  }
  let absent = false
  try {
    return await openDB(name, undefined, {
      upgrade(_db, old, _version, tx) {
        if (!old) {
          absent = true
          tx.abort()
        }
      },
    })
  } catch (e) {
    if (!absent) throw e
  }
}

// Existing stores contain immutable Blob objects or small value records. Copy once under
// a single destination transaction so a v3 reset never erases or reimports a v2 cache.
export function isolated(
  name: string,
  legacy: string,
  define: (db: IDBPDatabase) => void,
  stores?: string[],
) {
  let ready: Promise<IDBPDatabase> | undefined
  const open = async () => {
    const d = await openDB(name, 1, {
      upgrade(db) {
        define(db)
        db.createObjectStore('_migration')
      },
      terminated() {
        ready = undefined
      },
    })
    if (await d.get('_migration', 'v2')) return d
    const old = await prior(legacy)
    try {
      const tables = old
        ? [...old.objectStoreNames].filter(
            (t) => d.objectStoreNames.contains(t) && (!stores || stores.includes(t)),
          )
        : []
      const data = await Promise.all(
        tables.map(async (t) => {
          const s = old!.transaction(t).store
          const [keys, values] = await Promise.all([s.getAllKeys(), s.getAll()])
          return { t, keys, values }
        }),
      )
      const tx = d.transaction(['_migration', ...tables], 'readwrite')
      const marker = tx.objectStore('_migration')
      if (!(await marker.get('v2'))) {
        for (const { t, keys, values } of data) {
          const dest = tx.objectStore(t)
          for (let i = 0; i < keys.length; i++) {
            if (dest.keyPath === null) await dest.put(values[i], keys[i])
            else await dest.put(values[i])
          }
        }
        await marker.put({ at: Date.now(), tables }, 'v2')
      }
      await tx.done
      return d
    } finally {
      old?.close()
    }
  }
  return () =>
    (ready ??= open().catch((e) => {
      ready = undefined
      throw e
    }))
}
