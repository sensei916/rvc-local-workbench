export type VoiceStatus = {
  history: boolean
  missing: boolean
  ready: boolean
  installed: boolean
  verified: boolean
  downloadable: boolean
  reason: string
  revision: string
  rights: 'pending' | 'personal' | 'original'
  reviewed: boolean
}
export type Voice = {
  status?: VoiceStatus
  id: string
  zh: string
  en: string
  group: string
  rate: number
  index: number
  encoder: string
  center: number
  noise: number
  hash: string
  retrieval: string
  cached: boolean
}
export type Mode = 'voice' | 'song' | 'chorus'
export type Scene = 'natural' | 'smooth' | 'song' | 'subtle'
export type Settings = {
  pitch: number
  indexRate: number
  protect: number
  rmsMixRate: number
  filterRadius: number
  registerAdaptation: number
  registerPitch: number
}
export type Update = {
  phase: string
  humanMessageZh: string
  humanMessageEn: string
  percent: number
  etaSec: number | null
  bytesLoaded: number
  bytesTotal: number
  detail: string
}
export type Task = { signal?: AbortSignal; onProgress?: (e: Update) => void }
export type DownloadConsent = {
  sources?: string[]
  licenses?: string[]
  cachedBytes?: number
  keys: string[]
  bytes: number
  completeSize: boolean
  paired: boolean
}
export type DownloadLimit = { allowedModelDownloads?: string[] }
export type Segment = { id: string; start: number }
export type Range = readonly [number, number]
export type Request = Task &
  DownloadLimit & {
    input: AudioBuffer
    modelId: string
    scene?: Scene
    overrides?: Partial<Settings>
    previewRangeSec?: Range
    clipRangeSec?: Range
    pitchSteps?: Float32Array
    skipHistory?: boolean
    segments?: Segment[]
    crossfadeMs?: number
  }
export type Batch = Omit<Request, 'modelId'> & {
  modelIds: string[]
  mode: 'voice' | 'song'
}
export type Stems = {
  vocal: Float32Array
  back: Float32Array[]
  reference: Float32Array[]
  rate: number
}
export type Mix = {
  vocalDb?: number
  backingDb?: number
  muteVocal?: boolean
  muteBacking?: boolean
}
export type Render = {
  provider?: string
  audio: AudioBuffer
  mode: string
  params: Record<string, Settings>
  stems: Stems
  modelIds: string[]
  previewRangeSec?: Range
  historyId?: string
  historyError?: string
}
export type Entry = {
  audio: Blob
  mode: string
  params: Record<string, Settings>
  modelIds: string[]
  segments: Segment[]
  created: number
  id: string
}
export type Health = {
  isSong: boolean
  peak: number
  clipped: boolean
  lufs: number
  noiseFloorDb: number
  bestStartSec: number
  bestEndSec: number
}
export type Options = Task &
  DownloadLimit & {
    scene?: Scene
    mode?: Mode
    modelId?: string
    overrides?: Partial<Settings>
  }
export type Recommendation = {
  controls: Settings
  source: number
  target: number
  reliable: boolean
  wide: boolean
}
export type Capture = {
  pause(): void
  resume(): void
  stop(): Promise<AudioBuffer>
  cancel(): void
}
export type Format = 'mp3' | 'wav' | 'wav16' | 'wav24'
export type MediaSupport = Partial<Record<'webm' | 'mp4' | 'flac' | 'opus', string>>
export type ModelSpec = {
  engine: 'AFM1' | 'RVC'
  revision: string
  nativeRate: number
  encoder: string
  pitch: string
  dynamicFrames: boolean | 'inspect'
  inputs: string[]
  outputs: string[]
  retrieval: number
  precision: 'FP32'
  backends: string[]
  licenses: string[]
  bytes?: number
  parts?: number
  conditional: string[]
  estimateMiB: number
}
export interface VoiceStudioAdapter {
  describeModel?(voice: Voice): ModelSpec
  installVoice?(
    voice: Voice,
    approve: (plan: DownloadConsent, signal?: AbortSignal) => Promise<boolean>,
    task?: Task,
  ): Promise<void>
  inspectEncoders?(width?: number, height?: number, channels?: number): Promise<MediaSupport>
  exportEncoded?(input: AudioBuffer, format: 'opus' | 'flac', task?: Task): Promise<Blob>
  getCapabilities(): {
    version?: 2 | 3
    threads?: number
    wasm?: boolean
    features?: {
      audioDecode: boolean
      F0: boolean
      separation: boolean
      RVC: boolean
      multiTrack: boolean
      encoder: string[]
      preview: boolean
      cache: boolean
      jobControl: string[]
      opfs: boolean
      worklet: boolean
    }
    backend: string
    webgl: boolean
    demo: boolean
    video: string[]
  }
  authorizeSources?(p: import('../engine/assets/authorization').Permit[]): Promise<void>
  revokeSources?(): Promise<void>
  getPermits?(): Promise<import('../engine/assets/authorization').Permit[]>
  probeGPU?(): Promise<boolean>
  getAccessRevision?(mode: Mode, ids: string[]): Promise<string>
  confirmCachedRights?(keys: string[]): Promise<void>
  removeResource?(key: string): Promise<void>
  selectProfile?(logical: string, key?: string): Promise<void>
  getCacheStatus(): Promise<{
    active?: Record<string, string>
    items: {
      key: string
      hash: string
      size: number
      logical?: string
      origin?: string
      authorized?: boolean
    }[]
    bytes: number
  }>
  clearCache(): Promise<void>
  inspectBaseAssets?(task?: Task): Promise<DownloadConsent | null>
  preloadBaseModels(opts?: Task & DownloadLimit): Promise<void>
  inspectProjectAssets?(ids: string[], song: boolean, task?: Task): Promise<DownloadConsent | null>
  inspectConversionAssets(
    req: Request,
    mode: Mode,
    audition?: string[],
  ): Promise<DownloadConsent | null>
  inspectAnalysisAssets(mode: Mode, task?: Task): Promise<DownloadConsent | null>
  listModels(filters?: { group?: string; collection?: string; query?: string }): Promise<Voice[]>
  getCollections(): Promise<{ name: string; ids: string[] }[]>
  setCollection(name: string, ids: string[] | null): Promise<unknown>
  importLocalModel(
    files: File[],
    opts?: Task & { modelId?: string; rate?: number; encoder?: string; rightsConfirmed?: boolean },
  ): Promise<{ id: string } | undefined>
  exportModelPackage(id: string): Promise<Blob>
  getPreviewAudio(id: string, opts?: Task): Promise<Blob>
  setPreviewAudio(id: string, input: AudioBuffer, opts?: Task): Promise<void>
  recordTake?: typeof import('../engine/runtime/take').openTake
  recordMicrophone(
    opts?: Task & { onLevel?: (level: number, time: number) => void },
  ): Promise<Capture>
  decodeAudio(data: Blob, signal?: AbortSignal): Promise<AudioBuffer>
  inspectInput(input: AudioBuffer, opts?: Task): Promise<Health>
  analyzeInputAudio(
    input: AudioBuffer,
    opts?: Options,
  ): Promise<
    Health & {
      medianF0Hz: number
      recommendation: Recommendation
      tips: { zh: string; en: string }[]
    }
  >
  computeAutoParameters(input: AudioBuffer, id: string, opts?: Options): Promise<Recommendation>
  listTtsVoices(): { language: string; name: string }[]
  synthesizeLocalTts(
    text: string,
    opts?: Task & {
      language?: string
      voice?: string
      speed?: number
      style?: number
    },
  ): Promise<AudioBuffer>
  convertVoice(req: Request): Promise<Render>
  convertSong(req: Request): Promise<Render>
  convertChorus(req: Request): Promise<Render>
  auditionMultipleVoices(req: Batch): Promise<Render[]>
  createMonitor(
    ctx: AudioContext,
    stems: Stems,
    destination?: AudioNode,
  ): {
    update(o: Mix): void
    start(offset?: number): void
    stop(): void
    reset(): void
  }
  renderMix(stems: Stems, mix?: Mix, opts?: Task): Promise<AudioBuffer>
  exportAudio(input: AudioBuffer, format?: Format, opts?: Task): Promise<Blob>
  exportVideo(
    canvas: HTMLCanvasElement,
    input: AudioBuffer,
    format: 'webm' | 'mp4',
    opts?: Task & { draw?: (t: number) => void },
  ): Promise<Blob>
  getHistory(): Promise<Entry[]>
  clearHistory(): Promise<unknown>
}
