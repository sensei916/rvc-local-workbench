import { audible, validateProject, type Project } from '../timeline/model'
import type { VoiceStudioAdapter } from '../contracts/engine'
export type Node = { id: string; depends: string[]; execute: () => Promise<void> }
export async function graph(
  nodes: Node[],
  check?: (id: string) => Promise<void>,
  signal?: AbortSignal,
) {
  const pending = new Map(nodes.map((n) => [n.id, n]))
  if (pending.size !== nodes.length) throw Error('DUPLICATE JOB')
  const complete = new Set<string>()
  while (pending.size) {
    signal?.throwIfAborted()
    const next = [...pending.values()].find((n) => n.depends.every((id) => complete.has(id)))
    if (!next) throw Error('JOB CYCLE OR MISSING INPUT')
    await next.execute()
    signal?.throwIfAborted()
    await check?.(next.id)
    complete.add(next.id)
    pending.delete(next.id)
  }
}
export async function pinRevisions(e: VoiceStudioAdapter, p: Project) {
  const q = structuredClone(p),
    resolved = new Map<string, string>()
  let changed = false
  for (const lane of audible(q))
    for (const c of lane.clips) {
      if (!c.voice) continue
      if (!e.getAccessRevision) throw Error('ADAPTER CAPABILITY')
      const id = c.mode + '/' + c.voice
      const revision = resolved.get(id) ?? (await e.getAccessRevision(c.mode, [c.voice]))
      resolved.set(id, revision)
      if (c.binding && c.binding !== revision) throw Error('STALE REVISION · ' + c.name)
      if (!c.binding) {
        c.binding = revision
        changed = true
      }
    }
  if (!changed) return p
  q.updated = Math.max(p.updated + 1, Date.now())
  return validateProject(q)
}
