import {
  cacheInfo,
  clear,
  voices,
  importModels,
  packageVoice,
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
import { events, run, type Task, type Emit } from '../engine/runtime/worker'
import { excerpt, timeline, type RangeSec } from '../engine/pipelines/range'
import {
  inspect,
  parameters,
  advice,
  controls,
  type Scene,
} from '../engine/analysis/doctor'
import { amp, type Track, type PCM } from '../engine/dsp'
import type { Controls } from '../engine/pitch'
import { chorus, type Segment } from '../engine/audio'

type Input = AudioBuffer | Track
type Config = {
  mirrors?: string[]
  pins?: Record<string, string>
  gpu?: boolean
  history?: boolean
}
type Mode = 'voice' | 'song' | 'chorus' | 'auto'
type Tuning = {
  scene?: Scene
  overrides?: Partial<Controls>
  automatic?: boolean
}
export type Request = Task &
  Tuning & {
    input: Input
    modelId: string
    mode?: Mode
    segments?: Segment[]
    crossfadeMs?: number
    previewRangeSec?: RangeSec
    schedule?: 'buffer' | 'stream'
  }
type Health = ReturnType<typeof inspect> & {
  medianF0Hz: number
  recommendation: ReturnType<typeof parameters>
  tips: ReturnType<typeof advice>
}
type Bundle = {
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
      mirror: mirrors
        .map((x) => (x ? new URL(x, document.baseURI).href : ''))
        .filter(Boolean),
      pins: config.pins,
      gpu: config.gpu ?? 'gpu' in navigator,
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
    format: 'wav' | 'wav16' | 'mp3' = 'wav',
    opts: Task = {},
  ) {
    const emit = events(opts)
    emit('export')
    const b = await run<Blob>(
      {
        kind: format === 'mp3' ? 'mp3' : 'wav',
        track: track(input),
        bits: format === 'wav16' ? 16 : 32,
      },
      emit,
      opts.signal,
    )
    emit('done')
    return b
  }
  async function analyzeInputAudio(
    input: Input,
    opts: Task & Tuning & { modelId?: string; mode?: Mode } = {},
  ) {
    const emit = events(opts)
    const result = await run<Health>(
      {
        ...setup(),
        input: track(input),
        auto: true,
        doctor: true,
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
  async function mix(
    stems: Stems,
    o: Mix,
    emit: Emit,
    signal?: AbortSignal,
    match = false,
  ) {
    const { vocal, back, rate, reference } = stems
    if (
      !gains(o).every(Number.isFinite) ||
      back.some((c) => c.length !== vocal.length)
    )
      throw Error('MIX')
    emit('mix')
    return run<Track>(
      { kind: 'mix', vocal, back, rate, reference, match, gains: gains(o) },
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
    let range = previewRangeSec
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
    const { input, trim, from, until } = excerpt(t, range)
    const cues =
      mode === 'chorus' ? timeline(segments, from, until, duration) : []
    const ids = audition ?? (cues.length ? cues.map((x) => x.id) : [modelId])
    const roster = await resolve(ids)
    const bundle = await run<Bundle>(
      {
        ...setup(),
        input,
        voices: roster,
        mode: mode === 'voice' ? 0 : mode === 'song' ? 1 : 2,
        controls: controls(req.overrides ?? {}),
        scene: req.scene,
        overrides: req.overrides,
        automatic: req.automatic !== false,
        auto: false,
        schedule: req.schedule ?? 'stream',
        audition: !!audition,
      },
      emit,
      signal,
    )
    const { tracks, settings } = bundle
    const results = []
    for (const v of audition ? roster : [roster[0]]) {
      signal?.throwIfAborted()
      const { rate, back, reference } = audition
        ? bundle.stems.get(v.rate)!
        : bundle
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
      const params = Object.fromEntries(
        modelIds.map((id) => [id, settings.get(id)!]),
      )
      let historyId: string | undefined, historyError: string | undefined
      if (!range && config.history !== false) {
        try {
          const file = await run<Blob>(
            { kind: 'wav', track: audio },
            emit,
            signal,
          )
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
  return {
    listVoices,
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
      return { ...info, bytes: info.items.reduce((s, x) => s + x.size, 0) }
    },
    clearCache: async () => {
      await Promise.all([clear(), clearPreviews()])
    },
    preloadBaseModels: async (opts: Task = {}) => {
      const emit = events(opts)
      await run({ ...setup(), kind: 'warm' }, emit, opts.signal)
      emit('done')
    },
    importModels: async (
      files: File[],
      opts: { modelId?: string; rate?: number; encoder?: string } = {},
    ) => {
      const [target] = await resolve([opts.modelId ?? voices[0].id])
      return importModels(
        files,
        target,
        opts.rate ?? target.rate,
        opts.encoder ?? target.encoder,
        !opts.modelId,
      )
    },
    exportModel: async (id: string) => packageVoice((await resolve([id]))[0]),
    setPreviewAudio: async (id: string, input: Input, opts: Task = {}) => {
      await resolve([id])
      const { rate, channels } = track(input)
      if (!channels.length || channels[0].length < rate * 3)
        throw Error('PREVIEW_DURATION')
      const clip = await exportAudio(
        { rate, channels: [channels[0].slice(0, rate * 3)] },
        'wav16',
        opts,
      )
      await savePreview(id, clip, opts.signal)
    },
    getPreviewAudio: (id: string, opts: Task = {}) =>
      preview(id, mirrors, opts.signal),
    analyzeInputAudio,
    computeAutoParameters: async (
      input: Input,
      modelId: string,
      opts: Task & Tuning & { mode?: Mode } = {},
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
    createMonitor(
      ctx: AudioContext,
      stems: Stems,
      destination: AudioNode = ctx.destination,
    ) {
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
    exportVideo: (
      canvas: HTMLCanvasElement,
      input: Input,
      format: 'webm' | 'mp4',
      opts: Task & { draw?: (t: number) => void } = {},
    ) => exportVideo(canvas, track(input), format, opts.signal, opts.draw),
  }
}
export const localRvcEngine = createLocalRvcEngine()
