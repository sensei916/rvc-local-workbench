import { probeGPU } from '../engine/runtime/capabilities'
import { recordRun, rightsSnapshot, signature, type Permit } from '../engine/assets/authorization'
import {
  cacheInfo,
  clear,
  voices,
  mappedVoices,
  getAccess,
  approvedPlan,
  confirmExisting,
  removeResource,
  selectProfile,
  bases,
  packageVoice,
  inferenceResources,
} from '../engine/store'
import { defaultMirrors } from '../engine/assets/download'
import {
  listVoices,
  getHistory,
  remember,
  clearHistory,
  getCollections,
  setCollection,
  preview,
  savePreview,
  clearPreviews,
} from '../engine/assets/library'
import {
  audioBuffer,
  track,
  decodeAudio,
  exportVideo,
  recordMicrophone,
} from '../engine/runtime/media'
import { events, run, releaseEngines, type Task, type Emit } from '../engine/runtime/worker'
import { excerpt, timeline, type RangeSec } from '../engine/pipelines/range'
import { inspect, parameters, advice, controls, type Scene } from '../engine/analysis/doctor'
import { amp, type Track, type PCM } from '../engine/dsp'
import type { Controls } from '../engine/pitch'
import { chorus, type Segment } from '../engine/audio'

type Input = AudioBuffer | Track
type Config = {
  mirrors?: string[]
  pins?: Record<string, string>
  gpu?: boolean
  history?: boolean
  permits?: Permit[]
}
type Mode = 'voice' | 'song' | 'chorus' | 'auto'
type Tuning = {
  scene?: Scene
  overrides?: Partial<Controls>
  automatic?: boolean
}
export type Request = Task &
  Tuning & {
    allowedModelDownloads?: string[]
    input: Input
    modelId: string
    mode?: Mode
    segments?: Segment[]
    crossfadeMs?: number
    previewRangeSec?: RangeSec
    clipRangeSec?: RangeSec
    pitchSteps?: Float32Array
    skipHistory?: boolean
    schedule?: 'buffer' | 'stream'
  }
type Health = ReturnType<typeof inspect> & {
  medianF0Hz: number
  recommendation: ReturnType<typeof parameters>
  tips: ReturnType<typeof advice>
}
type Bundle = {
  provider?: string
  stems: Map<number, { rate: number; back: PCM[]; reference: PCM[] }>
  rate: number
  tracks: Map<string, PCM>
  settings: Map<string, Controls>
  reference: PCM[]
  back: PCM[]
}
type Mix = {
  vocalDb?: number
  backingDb?: number
  muteVocal?: boolean
  muteBacking?: boolean
}
type Stems = { vocal: PCM; back: PCM[]; reference: PCM[]; rate: number }
const gains = (o: Mix) => [
  o.muteVocal ? 0 : amp(o.vocalDb ?? 0),
  o.muteBacking ? 0 : amp(o.backingDb ?? 0),
]
export function createLocalRvcEngine(config: Config = {}) {
  const mirrors = config.mirrors ?? defaultMirrors
  function setup() {
    return {
      mirror: mirrors.map((x) => (x ? new URL(x, document.baseURI).href : '')).filter(Boolean),
      pins: config.pins,
      gpu: config.gpu ?? true,
    }
  }
  async function protectedJob(
    mode: number,
    roster: Awaited<ReturnType<typeof resolve>>,
    allowed: string[] = [],
    analysis = false,
  ) {
    const keys = inferenceResources(mode, roster, analysis)
    const access = await getAccess(keys, setup().mirror, config.permits, roster)
    if (access.needed.some((k) => !allowed.includes(k))) throw Error('MODEL DOWNLOAD NOT APPROVED')
    return {
      access,
      mirror: access.sources,
      pins: { ...config.pins, ...access.hashes },
      gpu: setup().gpu && (await probeGPU()),
    }
  }
  async function resolve(ids: string[]) {
    const library = [...voices, ...(await cacheInfo()).custom]
    return [...new Set(ids)].map((id) => {
      const v = library.find((v) => v.id === id)
      if (!v) throw Error('VOICE · ' + id)
      return v
    })
  }
  async function exportAudio(
    input: Input,
    format: 'wav' | 'wav16' | 'wav24' | 'mp3' = 'wav',
    opts: Task = {},
  ) {
    const emit = events(opts)
    emit('export')
    const b = await run<Blob>(
      {
        kind: format === 'mp3' ? 'mp3' : 'wav',
        track: track(input),
        bits: format === 'wav16' ? 16 : format === 'wav24' ? 24 : 32,
      },
      emit,
      opts.signal,
    )
    emit('done')
    return b
  }
  async function analyzeInputAudio(
    input: Input,
    opts: Task & Tuning & { modelId?: string; mode?: Mode; allowedModelDownloads?: string[] } = {},
  ) {
    const emit = events(opts)
    const result = await run<Health>(
      {
        ...(await protectedJob(
          Number(opts.mode === 'song' || opts.mode === 'chorus'),
          [],
          opts.allowedModelDownloads,
          true,
        )),
        input: track(input),
        auto: true,
        doctor: true,
        allowedModelDownloads: opts.allowedModelDownloads,
        mode: Number(opts.mode === 'song' || opts.mode === 'chorus'),
        voices: await resolve([opts.modelId ?? voices[0].id]),
        scene: opts.scene,
        overrides: opts.overrides,
      },
      emit,
      opts.signal,
    )
    emit('done')
    return result
  }
  async function mix(stems: Stems, o: Mix, emit: Emit, signal?: AbortSignal, match = false) {
    const { vocal, back, rate, reference } = stems
    if (!gains(o).every(Number.isFinite) || back.some((c) => c.length !== vocal.length))
      throw Error('MIX')
    emit('mix')
    return run<Track>(
      {
        kind: 'mix',
        vocal,
        back,
        rate,
        reference: match && back.length ? reference : [],
        match,
        gains: gains(o),
      },
      emit,
      signal,
    )
  }
  async function process(req: Request, audition?: string[]) {
    const { signal, previewRangeSec, segments = [], modelId } = req,
      emit = events(req)
    emit('load')
    const t = track(req.input),
      duration = t.channels[0].length / t.rate
    let range = previewRangeSec ?? req.clipRangeSec
    let mode = req.mode ?? 'auto'
    if (mode === 'auto' || (audition && !range)) {
      const info = await run<ReturnType<typeof inspect>>(
        { kind: 'inspect', input: range ? excerpt(t, range).input : t },
        emit,
        signal,
      )
      if (mode === 'auto') mode = info.isSong ? 'song' : 'voice'
      if (audition && !range) range = [info.bestStartSec, info.bestEndSec]
    }
    const { input, trim, from, until } = excerpt(t, range, !!req.clipRangeSec)
    const cues = conversionTimeline(mode, segments, from, until, duration)
    const ids = audition ?? (cues.length ? cues.map((x) => x.id) : [modelId])
    const roster = await resolve(ids)
    const safe = await protectedJob(Number(mode !== 'voice'), roster, req.allowedModelDownloads)
    const bundle = await run<Bundle>(
      {
        ...safe,
        exclusive: !!range,
        input,
        voices: roster,
        mode: mode === 'voice' ? 0 : mode === 'song' ? 1 : 2,
        controls: controls(req.overrides ?? {}),
        pitchSteps: req.pitchSteps,
        pitchOffset: range ? Math.round((range[0] - from) * 100) : 0,
        scene: req.scene,
        overrides: req.overrides,
        automatic: req.automatic !== false,
        auto: false,
        schedule: req.schedule ?? 'stream',
        allowedModelDownloads: req.allowedModelDownloads,
        audition: !!audition,
      },
      emit,
      signal,
    )
    for (const v of roster) {
      const sub = Object.fromEntries(
        inferenceResources(0, [v]).map((k) => [k, safe.access.hashes[k]]),
      )
      await recordRun(signature({ ...safe.access, hashes: sub }), bundle.provider ?? 'ORT').catch(
        () => {},
      )
    }
    const { tracks, settings } = bundle
    const results = []
    for (const v of audition ? roster : [roster[0]]) {
      signal?.throwIfAborted()
      const { rate, back, reference } = audition ? bundle.stems.get(v.rate)! : bundle
      const vocal = cues.length
        ? await chorus(tracks, cues, rate, reference[0].length, req.crossfadeMs)
        : tracks.get(v.id)!
      const cut = (channels: PCM[]) => trim({ rate, channels }).channels
      const stems = {
        rate,
        vocal: cut([vocal])[0],
        back: cut(back),
        reference: cut(reference),
      }
      const audio = await mix(stems, {}, emit, signal, true)
      const modelIds = audition ? [v.id] : roster.map((v) => v.id)
      const params = Object.fromEntries(modelIds.map((id) => [id, settings.get(id)!]))
      let historyId: string | undefined, historyError: string | undefined
      if (!range && !req.skipHistory && config.history !== false) {
        try {
          const file = await run<Blob>({ kind: 'wav', track: audio }, emit, signal)
          historyId = await remember(
            { modelIds, params, mode, segments: cues, audio: file },
            signal,
          )
        } catch (e) {
          signal?.throwIfAborted()
          historyError = String(e)
        }
      }
      results.push({
        audio: audioBuffer(audio),
        provider: bundle.provider,
        stems,
        mode,
        params,
        modelIds,
        historyId,
        historyError,
        previewRangeSec: range,
      })
    }
    emit('done')
    return results
  }
  const conversionTimeline = (
    m: Mode,
    segments: Segment[],
    from: number,
    until: number,
    duration: number,
  ) => (m === 'chorus' ? timeline(segments, from, until, duration) : [])
  const inspectConversionAssets = async (
    req: Request,
    mode: Exclude<Mode, 'auto'>,
    audition?: string[],
  ) => {
    const t = track(req.input)
    const duration = t.channels[0].length / t.rate
    // Same rounded one-second context window as the conversion's excerpt.
    const start = req.previewRangeSec?.[0] ?? 0,
      end = req.previewRangeSec?.[1] ?? duration
    const from = Math.max(0, Math.round(start * t.rate) - t.rate) / t.rate
    const until = Math.min(t.channels[0].length, Math.round(end * t.rate) + t.rate) / t.rate
    const cues = conversionTimeline(mode, req.segments ?? [], from, until, duration)
    const ids = audition ?? (cues.length ? cues.map((c) => c.id) : [req.modelId])
    const roster = await resolve(ids)
    const { mirror, pins } = setup()
    return approvedPlan(
      inferenceResources(Number(mode !== 'voice'), roster),
      mirror,
      { signal: req.signal, pins },
      config.permits,
      roster,
    )
  }
  const inspectAnalysisAssets = (mode: Exclude<Mode, 'auto'>, task: Task = {}) => {
    const { mirror, pins } = setup()
    return approvedPlan(
      inferenceResources(Number(mode !== 'voice'), [], true),
      mirror,
      { signal: task.signal, pins },
      config.permits,
    )
  }
  return {
    listVoices: async (filters?: Parameters<typeof listVoices>[0]) =>
      mappedVoices(await listVoices(filters), setup().mirror, config.permits),
    confirmCachedRights: confirmExisting,
    removeResource: async (key: string) => {
      releaseEngines()
      await removeResource(key)
    },
    selectProfile: async (logical: string, key?: string) => {
      releaseEngines()
      await selectProfile(logical, key)
    },
    getAccessRevision: async (mode: Exclude<Mode, 'auto'>, ids: string[]) => {
      const roster = await resolve(ids)
      const access = await getAccess(
        inferenceResources(Number(mode !== 'voice'), roster),
        setup().mirror,
        config.permits,
        roster,
      )
      return signature(access)
    },
    inspectProjectAssets: async (ids: string[], song: boolean, task: Task = {}) => {
      const roster = await resolve(ids)
      return approvedPlan(
        inferenceResources(Number(song), roster),
        setup().mirror,
        { signal: task.signal, pins: config.pins },
        config.permits,
        roster,
      )
    },
    inspectConversionAssets,
    inspectAnalysisAssets,
    getCollections,
    setCollection,
    getHistory,
    clearHistory,
    decodeAudio,
    recordMicrophone,
    exportAudio,
    inspectInput: (input: Input, opts: Task = {}) =>
      run<ReturnType<typeof inspect>>(
        { kind: 'inspect', input: track(input) },
        events(opts),
        opts.signal,
      ),
    getCacheStatus: async () => {
      const info = await cacheInfo()
      const state = await rightsSnapshot()
      return {
        ...info,
        active: Object.fromEntries(state.active),
        items: info.items.map((x) => ({ ...x, authorized: state.yes.has(x.key + '@' + x.hash) })),
        bytes: info.items.reduce((s, x) => s + x.size, 0),
      }
    },
    clearCache: async () => {
      releaseEngines()
      await Promise.all([clear(), clearPreviews()])
    },
    inspectBaseAssets: (task: Task = {}) => {
      const { mirror, pins } = setup()
      return approvedPlan(bases, mirror, { signal: task.signal, pins }, config.permits)
    },
    preloadBaseModels: async (opts: Task & { allowedModelDownloads?: string[] } = {}) => {
      const emit = events(opts)
      const access = await getAccess(bases, setup().mirror, config.permits)
      const allowed = opts.allowedModelDownloads ?? []
      if (access.needed.some((k) => !allowed.includes(k)))
        throw Error('MODEL DOWNLOAD NOT APPROVED')
      await run(
        {
          kind: 'warm',
          access,
          keys: access.needed,
          mirror: access.sources,
          pins: access.hashes,
          allowedModelDownloads: allowed,
        },
        emit,
        opts.signal,
      )
      emit('done')
    },
    importModels: async (
      files: File[],
      opts: Task & {
        modelId?: string
        rate?: number
        encoder?: string
        rightsConfirmed?: boolean
      } = {},
    ) => {
      const [target] = await resolve([opts.modelId ?? voices[0].id])
      if (!opts.rightsConfirmed) throw Error('RIGHTS REQUIRED')
      releaseEngines()
      return run<import('../engine/store').Voice | undefined>(
        {
          kind: 'import',
          files,
          target,
          rate: opts.rate ?? target.rate,
          encoder: opts.encoder ?? target.encoder,
          asNew: !opts.modelId,
          rightsConfirmed: opts.rightsConfirmed,
        },
        events(opts),
        opts.signal,
      )
    },
    exportModel: async (id: string) => packageVoice((await resolve([id]))[0]),
    setPreviewAudio: async (id: string, input: Input, opts: Task = {}) => {
      await resolve([id])
      const { rate, channels } = track(input)
      if (!channels.length || channels[0].length < rate * 3) throw Error('PREVIEW_DURATION')
      const clip = await exportAudio(
        { rate, channels: [channels[0].slice(0, rate * 3)] },
        'wav16',
        opts,
      )
      await savePreview(id, clip, opts.signal)
    },
    getPreviewAudio: (id: string, opts: Task = {}) => preview(id, [], opts.signal),
    analyzeInputAudio,
    computeAutoParameters: async (
      input: Input,
      modelId: string,
      opts: Task & Tuning & { mode?: Mode; allowedModelDownloads?: string[] } = {},
    ) => (await analyzeInputAudio(input, { ...opts, modelId })).recommendation,
    convert: async (req: Request) => (await process(req))[0],
    auditionMultipleVoices: (
      req: Omit<Request, 'modelId' | 'mode'> & {
        modelIds: string[]
        mode?: Exclude<Mode, 'chorus'>
      },
    ) => {
      if (
        !req.modelIds.length ||
        req.modelIds.length > 3 ||
        new Set(req.modelIds).size !== req.modelIds.length
      )
        throw Error('AUDITION · 1–3')
      return process({ ...req, modelId: req.modelIds[0] }, req.modelIds)
    },
    async synthesizeLocalTts(
      text: string,
      opts: Task & {
        language?: string
        voice?: string
        speed?: number
        style?: number
      } = {},
    ) {
      if (!text.trim()) throw Error('TEXT')
      const emit = events(opts)
      emit('tts')
      const result = await run<Track>(
        {
          kind: 'tts',
          text,
          language: opts.language ?? 'cmn',
          voice: opts.voice ?? 'f3',
          speed: opts.speed ?? 160,
          style: opts.style ?? 50,
        },
        emit,
        opts.signal,
      )
      emit('done')
      return audioBuffer(result)
    },
    async renderMix(stems: Stems, o: Mix = {}, opts: Task = {}) {
      const emit = events(opts),
        result = await mix(stems, o, emit, opts.signal)
      emit('done')
      return audioBuffer(result)
    },
    createMonitor(ctx: AudioContext, stems: Stems, destination: AudioNode = ctx.destination) {
      const nodes = [[stems.vocal], stems.back]
        .filter((a) => a.length)
        .map((channels) => {
          const src = ctx.createBufferSource(),
            gain = ctx.createGain()
          src.buffer = audioBuffer({ rate: stems.rate, channels })
          src.connect(gain).connect(destination)
          return { src, gain }
        })
      const update = (o: Mix = {}) =>
        nodes.forEach(({ gain }, i) =>
          gain.gain.setTargetAtTime(gains(o)[i], ctx.currentTime, 0.005),
        )
      return {
        update,
        reset: () => update(),
        start: (offset = 0) => {
          const time = ctx.currentTime + 0.02
          nodes.forEach(({ src }) => src.start(time, offset))
        },
        stop: () =>
          nodes.forEach(({ src, gain }) => {
            try {
              src.stop()
            } finally {
              src.disconnect()
              gain.disconnect()
            }
          }),
      }
    },
    inspectEncoders: async (width = 1280, height = 720, channels = 2) =>
      (await import('../engine/runtime/containers')).capabilities(width, height, channels),
    exportEncoded: async (input: Input, format: 'flac' | 'opus', opts: Task = {}) => {
      const t = track(input)
      if (format === 'flac') {
        const emit = events(opts)
        const blob = await run<Blob>({ kind: 'flac', track: t }, emit, opts.signal)
        emit('done', 1)
        return blob
      }
      return (await import('../engine/runtime/containers')).encode(t, 'opus', opts)
    },
    exportVideo: (
      canvas: HTMLCanvasElement,
      input: Input,
      format: 'webm' | 'mp4',
      opts: Task & { draw?: (t: number) => void } = {},
    ) => exportVideo(canvas, track(input), format, opts.signal, opts.draw, opts.onProgress),
  }
}
export const localRvcEngine = createLocalRvcEngine()
