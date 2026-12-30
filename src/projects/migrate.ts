import { prior, studioDB } from './database'
import { checkNative } from './pcm'
import { shaBlob, writeBlob, verifiedBlob } from './files'
import { sourcesOf, validateSession, type Snapshot } from './store'
import { uid, type Session } from '../timeline/model'

// Authenticate the original manifest before calling this function on ZIP contents.
// V2 and V3 deliberately use disjoint databases, IDs, caches and SW scopes.
export function upgraded(value: unknown, newId = uid()): Session {
  const s = structuredClone(value) as Session
  if (!s?.project || Number(s.project.version) !== 2) throw Error('PROJECT VERSION')
  const oldId = s.project.id
  s.project = {
    ...s.project,
    version: 3,
    id: newId,
    migratedFrom: oldId,
    markers: [],
    title: String(s.project.title).slice(0, 87) + ' · 2.0 副本',
  }
  return validateSession(s)
}
export async function migrateProjects() {
  const d = await studioDB(),
    source = await prior('vela-resonance-projects')
  const outcome = { copied: 0, issues: [] as string[] }
  if (!source) return outcome
  try {
    if (
      !source.objectStoreNames.contains('projects') ||
      !source.objectStoreNames.contains('preferences')
    )
      throw Error('V2 SCHEMA')
    const active = await source.get('preferences', 'current')
    const sessions = [
      ...(await source.getAll('projects')).map((s) => ({ s, archived: false })),
      ...(await source.getAll('preferences', IDBKeyRange.bound('archive/', 'archive/\uffff'))).map(
        (s) => ({ s, archived: true }),
      ),
    ]
    const copied = new Set<string>()
    sessions.sort(
      (a, b) => Number(b.s?.project?.id === active) - Number(a.s?.project?.id === active),
    )
    for (const { s, archived } of sessions)
      try {
        const legacy = s.project.id,
          key = 'v2/' + legacy
        if (await d.get('preferences', key)) continue
        const next = upgraded(s),
          id = next.project.id
        const marks: Snapshot[] = source.objectStoreNames.contains('checkpoints')
          ? await source.getAll('checkpoints', IDBKeyRange.bound(legacy + '/', legacy + '/\uffff'))
          : []
        const snapshots: Snapshot[] = []
        for (const mark of marks) {
          try {
            const version = upgraded(mark.session, id)
            if (version.project.migratedFrom !== legacy) throw Error('V2 SNAPSHOT ID')
            snapshots.push({
              ...mark,
              key: id + '/' + mark.created + '/' + uid(),
              session: version,
            })
          } catch {
            outcome.issues.push(legacy + ' · 2.0 snapshot')
          }
        }
        for (const version of [next, ...snapshots.map((s) => s.session)]) {
          for (const x of sourcesOf(version)) {
            if (copied.has(x.id)) continue
            try {
              await checkNative(await verifiedBlob(x.id), x)
              copied.add(x.id)
              continue
            } catch {
              /* read the old asset below */
            }
            const slot = await source.get('index', x.id)
            if (!slot) throw Error('V2 ASSET MISSING · ' + x.id.slice(0, 8))
            let b: Blob
            if (slot.storage === 'opfs') {
              const origin = await navigator.storage.getDirectory()
              const files = await origin.getDirectoryHandle('vela-resonance-v2')
              b = await (await files.getFileHandle(x.id + '.wav')).getFile()
            } else b = await source.get('assets', x.id)
            if (!b || b.size !== slot.size || (await shaBlob(b)) !== x.id)
              throw Error('V2 ASSET SHA-256')
            await checkNative(b, x)
            await writeBlob(
              b,
              x.id,
              !!slot.original || version.project.sources.some((v) => v.id === x.id),
            )
            copied.add(x.id)
          }
        }
        const tx = d.transaction(['projects', 'preferences', 'checkpoints'], 'readwrite'),
          pref = tx.objectStore('preferences')
        if (!(await pref.get(key))) {
          if (archived) await pref.put(next, 'archive/' + id)
          else await tx.objectStore('projects').put(next, id)
          for (const mark of snapshots) await tx.objectStore('checkpoints').put(mark, mark.key)
          if (!archived && legacy === active && !(await pref.get('current')))
            await pref.put(id, 'current')
          await pref.put(id, key)
          outcome.copied++
        }
        await tx.done
      } catch (e) {
        outcome.issues.push(String(e))
      }
  } finally {
    source.close()
  }
  return outcome
}
