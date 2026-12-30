import type { VoiceStudioAdapter, Update, Settings } from '../contracts/engine'
import { pitchPlan, type Clip, type Source, type NativeResult } from '../timeline/model'
import { stageKey } from './renderGraph'
import { cacheGet, cachePut } from '../projects/store'
import { readExcerpt, storeNative, joinNative, verifyWaves } from '../workers/studio'
import type { Slice } from '../engine/mix/stitch'

type Result = Slice & { params: Record<string, Settings>; provider?: string }
export async function rangeRender(
  engine: VoiceStudioAdapter,
  clip: Clip,
  s: Source,
  revision: string,
  rate: number,
  provider: string,
  allowed: string[],
  report: (u: Update) => void,
  signal?: AbortSignal,
  mark?: (id: string) => Promise<void>,
) {
  const slices: Slice[] = [],
    duration = clip.until - clip.from
  const lowMem =
    ((globalThis.navigator as Navigator & { deviceMemory?: number })?.deviceMemory ?? 4) < 4
  const count = Math.ceil(duration / ((lowMem ? 12 : 24) * s.rate))
  const step = Math.ceil(duration / count)
  const overlap = Math.round(0.08 * s.rate)
  let params: NativeResult['parameters'] = {},
    hits = 0,
    backend: string | undefined
  for (let i = 0; i < count; i++) {
    signal?.throwIfAborted()
    const left = Math.max(clip.from, clip.from + i * step - overlap),
      right = Math.min(clip.until, clip.from + (i + 1) * step + overlap)
    const from = Math.max(0, left - s.rate),
      until = Math.min(s.length, right + s.rate)
    const curve = pitchPlan(clip, s, left, right)
    const at = Math.round(((left - clip.from) * rate) / s.rate)
    // Only the effective control samples of this range enter the address.
    const settings = params[clip.voice] ?? clip.controls
    const key =
      'range/' +
      (await stageKey(
        'rvc',
        [s.id, revision],
        {
          sourceRate: s.rate,
          from,
          until,
          left,
          right,
          origin: clip.from,
          mode: clip.mode,
          voice: clip.voice,
          scene: clip.scene,
          settings,
          curve: curve ? Array.from(curve) : null,
        },
        rate,
        provider,
      ))
    let segment = await cacheGet<Result>(key)
    if (segment) {
      try {
        if (segment.at !== at || segment.vocal.rate !== rate) throw Error('STALE')
        await verifyWaves(segment.backing ? [segment.vocal, segment.backing] : [segment.vocal], {
          signal,
        })
        hits++
      } catch {
        signal?.throwIfAborted()
        segment = undefined
      }
    }
    if (!segment) {
      const input = await readExcerpt(s, from, until, { signal })
      const req = {
        input,
        modelId: clip.voice,
        scene: clip.scene,
        overrides: settings,
        pitchSteps: curve,
        clipRangeSec: [(left - from) / s.rate, (right - from) / s.rate] as const,
        signal,
        onProgress: (u: Update) =>
          report({
            ...u,
            percent: (95 * (i + u.percent / 100)) / count,
            detail: i + 1 + ' / ' + count + ' · ' + u.detail,
          }),
        allowedModelDownloads: allowed,
        skipHistory: true,
      }
      const r = await (clip.mode === 'song' ? engine.convertSong(req) : engine.convertVoice(req))
      if (
        r.stems.rate !== rate ||
        Math.abs(r.stems.vocal.length - Math.round(((right - left) * rate) / s.rate)) > 1
      )
        throw Error('RVC LENGTH')
      const outputs = await storeNative(r.stems.vocal, r.stems.back, rate, clip.name, { signal })
      segment = { at, ...outputs, params: r.params, provider: r.provider }
      if (!provider.includes('webgpu') || r.provider === 'WebGPU')
        await cachePut(key, segment, JSON.stringify(segment).length * 2)
    }
    slices.push({ at, vocal: segment.vocal, backing: segment.backing })
    if (!i) params = segment.params
    backend = !i ? segment.provider : backend === segment.provider ? backend : 'mixed'
    await mark?.('range/' + clip.id + '/' + i + '/' + key.slice(-12))
  }
  const stored = await joinNative(slices, Math.round((duration * rate) / s.rate), clip.name, {
    signal,
    onProgress: (u) => report({ ...u, percent: 95 + u.percent * 0.05 }),
  })
  return { stored, provider: backend, params, hits }
}
