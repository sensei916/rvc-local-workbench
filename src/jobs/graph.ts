import type { DownloadConsent, Task, VoiceStudioAdapter, Update } from '../contracts/engine'
import {
  audible,
  inputOf,
  sourceOf,
  pitchPlan,
  revision,
  validateProject,
  type NativeResult,
  type Project,
  type Bounce,
  type Source,
} from '../timeline/model'
import { digest, cacheGet, cachePut, verifiedBlob } from '../projects/store'
import { readAudio, storeNative, mixDown } from '../workers/studio'
import { events } from '../engine/runtime/worker'

import { pinRevisions, graph, type Node } from './core'
export { pinRevisions, graph, type Node } from './core'
export type RenderHooks = Task & {
  approve: (plan: DownloadConsent, signal?: AbortSignal) => Promise<boolean>
  checkpoint?: (id: string) => Promise<void>
}
export async function approval(plan: DownloadConsent | null, opts: RenderHooks) {
  opts.signal?.throwIfAborted()
  if (!plan) return []
  if (!(await opts.approve(plan, opts.signal))) throw new DOMException('Cancelled', 'AbortError')
  opts.signal?.throwIfAborted()
  return plan.keys
}
const stageVersion = 'resonance-2.0.0/400-40-100/rvc-4'
export async function renderProject(
  e: VoiceStudioAdapter,
  p: Project,
  opts: RenderHooks,
): Promise<Bounce> {
  validateProject(p)
  const begin = performance.now(),
    slots = audible(p)
      .flatMap((l) => l.clips)
      .filter((c) => c.voice)
  const parts: Record<string, NativeResult> = Object.create(null),
    ids = [...new Set(slots.map((c) => c.voice))]
  const isSong = slots.some((c) => c.mode === 'song')
  let allowed: string[] = [],
    cached = 0,
    done = 0
  const n = slots.length,
    share = n ? 0.8 : 0
  const nodes: Node[] = []
  const seen = new Map<string, NativeResult>()
  const check = () => opts.signal?.throwIfAborted()
  const report = (base: number, span: number) => (u: Update) => {
    const percent = Math.floor((base + (span * u.percent) / 100) * 100)
    opts.onProgress?.({
      ...u,
      percent,
      etaSec: percent
        ? Math.ceil((((performance.now() - begin) / 1000) * (100 - percent)) / percent)
        : null,
    })
  }
  const gpu = slots.length && (await e.probeGPU?.())
  const provider = gpu ? 'webgpu-f32' : 'wasm-f32/' + (e.getCapabilities().threads ?? 1)
  const roster = new Map((ids.length ? await e.listModels() : []).map((v) => [v.id, v]))
  nodes.push({
    id: 'access',
    depends: [],
    execute: async () => {
      if (!slots.length) return
      if (e.getCapabilities().demo) throw Error('RVC REQUIRED')
      if (!e.inspectProjectAssets || !e.getAccessRevision) throw Error('ADAPTER CAPABILITY')
      await pinRevisions(e, p)
      allowed = await approval(await e.inspectProjectAssets(ids, isSong, opts), opts)
    },
  })
  let previous: { id: string; buffer: AudioBuffer } | undefined
  const raw = async (s: Source) => {
    if (previous?.id === s.id) return previous.buffer
    previous = undefined
    const buffer = await readAudio(s, { signal: opts.signal })
    previous = { id: s.id, buffer }
    return buffer
  }
  for (const c of slots) {
    nodes.push({
      id: 'clip/' + c.id,
      depends: ['access'],
      execute: async () => {
        const s = sourceOf(p, c),
          v = roster.get(c.voice)
        if (!v) throw Error('VOICE · ' + c.voice)
        const access = await e.getAccessRevision!(c.mode, [c.voice])
        if (c.binding && c.binding !== access) throw Error('STALE REVISION · ' + c.name)
        const key = await digest({
          version: stageVersion,
          provider,
          access,
          clip: inputOf(c),
          rate: s.rate,
          channels: s.channels,
          network: v.hash,
          book: v.retrieval,
          native: v.rate,
          encoder: v.encoder,
        })
        const memoKey = 'native/' + key
        let hit = seen.get(key) ?? (await cacheGet<NativeResult>(memoKey))
        if (hit) {
          try {
            if (hit.key !== key || hit.revision !== access || hit.vocal.rate !== v.rate)
              throw Error('STALE')
            await verifiedBlob(hit.vocal.id)
            if (hit.backing) await verifiedBlob(hit.backing.id)
          } catch {
            hit = undefined
          }
        }
        const onProgress = report((share * done) / n, share / n)
        if (hit) {
          parts[c.id] = hit
          cached++
          events({ onProgress })('done', 1, 'cache · ' + c.name)
        } else {
          check()
          const input = await raw(s)
          const req = {
            input,
            modelId: c.voice,
            scene: c.scene,
            overrides: c.controls,
            clipRangeSec: [c.from / s.rate, c.until / s.rate] as const,
            pitchSteps: pitchPlan(c, s),
            signal: opts.signal,
            onProgress,
            allowedModelDownloads: allowed,
            skipHistory: true,
          }
          const result = await (c.mode === 'song' ? e.convertSong(req) : e.convertVoice(req))
          check()
          if (
            result.stems.rate !== v.rate ||
            Math.abs(
              result.stems.vocal.length - Math.round(((c.until - c.from) * v.rate) / s.rate),
            ) > 1
          )
            throw Error('RVC LENGTH')
          const stored = await storeNative(
            result.stems.vocal,
            result.stems.back,
            result.stems.rate,
            c.name,
            { signal: opts.signal },
          )
          const item = {
            key,
            ...stored,
            parameters: result.params,
            voice: c.voice,
            revision: access,
          }
          parts[c.id] = item
          seen.set(key, item)
          // Never cache a provider fallback under an accelerated key.
          if (!gpu || result.provider === 'WebGPU')
            await cachePut(memoKey, item, JSON.stringify(item).length * 2)
        }
        done++
      },
    })
  }
  let output: Bounce | undefined
  nodes.push({
    id: 'mix',
    depends: ['access', ...slots.map((c) => 'clip/' + c.id)],
    execute: async () => {
      previous = undefined
      check()
      const mixKey = await digest([
        stageVersion,
        revision(p),
        Object.entries(parts).map(([k, v]) => [k, v.key, v.vocal.id, v.backing?.id]),
      ])
      const cacheKey = 'mix/' + mixKey
      let result = await cacheGet<Awaited<ReturnType<typeof mixDown>>>(cacheKey)
      if (result) {
        try {
          for (const s of [result.master, ...result.stems]) await verifiedBlob(s.id)
          cached++
        } catch {
          result = undefined
        }
      }
      if (!result) {
        result = await mixDown(p, parts, {
          signal: opts.signal,
          onProgress: report(share, 1 - share),
        })
        await cachePut(cacheKey, result, JSON.stringify(result).length * 2)
      }
      output = {
        ...result,
        projectKey: revision(p),
        raw: Object.values(parts),
        seconds: (performance.now() - begin) / 1000,
        cached,
        created: Date.now(),
      }
    },
  })
  await graph(nodes, opts.checkpoint, opts.signal)
  events(opts)('done', 1)
  return output!
}
