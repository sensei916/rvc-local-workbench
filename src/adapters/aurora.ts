import {
  isPalette,
  definition,
  listPalettes,
  requirePalette,
  removePalette,
  installLocalPalette,
  installPalette,
  palettePlan,
} from '../engine/palette/registry'
import { events, run } from '../engine/runtime/worker'
import { audioBuffer, track } from '../engine/runtime/media'
import { excerpt } from '../engine/pipelines/range'
import { controls, presets } from '../engine/analysis/doctor'
import { defaults } from '../engine/pitch'
import type { VoiceStudioAdapter, Request, Render, Stems, Voice, Mode } from '../contracts/engine'
import { openTake } from '../engine/runtime/take'
import { fetchSchema } from '../engine/schema'

async function convert(r: Request): Promise<Render> {
  const record = await requirePalette(r.modelId),
    emit = events(r)
  const range = r.previewRangeSec ?? r.clipRangeSec
  const { input, from, trim } = excerpt(track(r.input), range, !!r.clipRangeSec)
  const scene = r.scene ?? 'natural'
  const opts = controls({ ...defaults, ...presets[scene], ...r.overrides })
  const strength = { natural: 1, smooth: 0.82, subtle: 0.48, song: 1.12 }[scene]
  const t = await run<Stems>(
    {
      kind: 'studio',
      action: 'aurora-fit',
      id: r.modelId,
      blob: record.blob,
      options: {
        pitch: opts.pitch,
        curve: r.pitchSteps,
        offset: range ? Math.round((range[0] - from) * 100) : 0,
        protect: opts.protect,
        strength,
        rms: opts.rmsMixRate,
      },
      input,
      exclusive: !!range,
      audition: !!r.previewRangeSec,
    },
    emit,
    r.signal,
  )
  const vocal = trim({ rate: t.rate, channels: [t.vocal] }).channels[0]
  const stems = { ...t, vocal, reference: trim({ rate: t.rate, channels: t.reference }).channels }
  emit('done', 1, 'AFM1')
  return {
    audio: audioBuffer({ rate: t.rate, channels: [vocal] }),
    stems,
    provider: 'AFM1 · CPU FP32',
    mode: 'voice',
    params: { [r.modelId]: opts },
    modelIds: [r.modelId],
    previewRangeSec: r.previewRangeSec,
  }
}
async function requireMode(mode: Mode, ids: string[]) {
  for (const id of ids)
    if (isPalette(id)) {
      if (mode !== 'voice') throw Error('AFM DRY ONLY')
      await requirePalette(id)
    }
}
export function withAurora(base: VoiceStudioAdapter): VoiceStudioAdapter {
  const engine: VoiceStudioAdapter = {
    ...base,
    recordTake: openTake,
    async listModels(filters) {
      const [voices, own] = await Promise.all([base.listModels(filters), listPalettes()])
      const collection = filters?.collection
        ? (await base.getCollections()).find((c) => c.name === filters.collection)?.ids
        : undefined
      return [
        ...own.filter(
          (v) =>
            (!filters?.group || v.group === filters.group) &&
            (!filters?.collection || collection?.includes(v.id)) &&
            (!filters?.query ||
              [v.zh, v.en, v.id].join(' ').toLowerCase().includes(filters.query.toLowerCase())),
        ),
        ...voices,
      ]
    },
    describeModel: fetchSchema,
    async getAccessRevision(mode, ids) {
      if (ids.some(isPalette)) {
        await requireMode(mode, ids)
        const other = ids.filter((id) => !isPalette(id))
        return [
          'AFM1/v1',
          ...ids.filter(isPalette).map((x) => definition(x).hash),
          other.length ? await base.getAccessRevision!(mode, other) : '',
        ].join('/')
      }
      return base.getAccessRevision!(mode, ids)
    },
    async inspectProjectAssets(ids, song, task) {
      const legacy = ids.filter((x) => !isPalette(x))
      for (const id of ids) if (isPalette(id)) await requirePalette(id)
      return legacy.length ? base.inspectProjectAssets!(legacy, song, task) : null
    },
    async inspectConversionAssets(req, mode, audition) {
      const ids = audition ?? [req.modelId]
      if (!ids.some(isPalette)) return base.inspectConversionAssets(req, mode, audition)
      await requireMode(mode, ids)
      const legacy = ids.filter((x) => !isPalette(x))
      if (!legacy.length) return null
      return base.inspectConversionAssets({ ...req, modelId: legacy[0] }, mode, legacy)
    },
    async auditionMultipleVoices(req) {
      if (!req.modelIds.some(isPalette)) return base.auditionMultipleVoices(req)
      if (req.modelIds.length > 3 || new Set(req.modelIds).size !== req.modelIds.length)
        throw Error('AUDITION')
      await requireMode(req.mode, req.modelIds)
      const native = req.modelIds.filter((x) => !isPalette(x))
      const other = native.length
        ? await base.auditionMultipleVoices({ ...req, modelIds: native })
        : []
      const out: Render[] = []
      for (const id of req.modelIds)
        out.push(isPalette(id) ? await convert({ ...req, modelId: id }) : other[native.indexOf(id)])
      return out
    },
    convertVoice: (r) => (isPalette(r.modelId) ? convert(r) : base.convertVoice(r)),
    convertSong: (r) =>
      isPalette(r.modelId) ? Promise.reject(Error('AFM DRY ONLY')) : base.convertSong(r),
    async importLocalModel(files, opts = {}) {
      if (files.length === 1 && /\.afm$/i.test(files[0].name)) {
        if (!opts.rightsConfirmed) throw Error('RIGHTS REQUIRED')
        return installLocalPalette(files[0], opts)
      }
      return base.importLocalModel(files, opts)
    },
    async getCacheStatus() {
      const [data, profiles] = await Promise.all([base.getCacheStatus(), listPalettes()])
      const extra = profiles
        .filter((v) => v.status?.verified)
        .map((v) => ({
          key: definition(v.id).key,
          size: definition(v.id).bytes,
          hash: v.hash,
          origin: 'synthetic',
          authorized: true,
        }))
      return {
        ...data,
        items: [...extra, ...data.items],
        bytes: data.bytes + extra.reduce((n, v) => n + v.size, 0),
      }
    },
    async clearCache() {
      await Promise.all([base.clearCache(), removePalette()])
    },
    async removeResource(key) {
      const id = key.replace(/\.(onnx|afm)$/, '')
      if (isPalette(id)) return removePalette(id)
      return base.removeResource!(key)
    },
    async exportModelPackage(id) {
      if (isPalette(id)) return (await requirePalette(id)).blob
      return base.exportModelPackage(id)
    },
    async installVoice(v: Voice, approve, task = {}) {
      if (isPalette(v.id)) {
        if (v.status?.verified) {
          await requirePalette(v.id)
          return
        }
        const plan = palettePlan(v.id)
        if (v.status?.reason !== 'resume' && !(await approve(plan, task.signal)))
          throw new DOMException('Cancelled', 'AbortError')
        await installPalette(v.id, plan.keys, task)
        return
      }
      const plan = await base.inspectProjectAssets!([v.id], false, task)
      if (plan && !(await approve(plan, task.signal)))
        throw new DOMException('Cancelled', 'AbortError')
      const { testVoice } = await import('../engine/palette/spectral')
      const result = await base.convertVoice({
        ...task,
        modelId: v.id,
        input: audioBuffer(testVoice()),
        skipHistory: true,
        allowedModelDownloads: plan?.keys ?? [],
      })
      if (
        result.stems.rate !== v.rate ||
        Math.abs(result.stems.vocal.length - v.rate * 0.8) > 1 ||
        !result.stems.vocal.every(Number.isFinite) ||
        !result.stems.vocal.some((x) => Math.abs(x) > 1e-8)
      )
        throw Error('MODEL TRIAL')
    },
  }
  return engine
}
