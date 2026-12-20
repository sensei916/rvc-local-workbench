export type Voice = {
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
export type Segment = { id: string; start: number }
export type Range = readonly [number, number]
export type Request = Task & {
  input: AudioBuffer
  modelId: string
  scene?: Scene
  overrides?: Partial<Settings>
  previewRangeSec?: Range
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
export type Options = Task & {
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
export type Format = 'mp3' | 'wav' | 'wav16'
export interface VoiceStudioAdapter {
  getCapabilities(): {
    backend: string
    webgl: boolean
    demo: boolean
    video: string[]
  }
  getCacheStatus(): Promise<{
    items: { key: string; hash: string; size: number }[]
    bytes: number
  }>
  clearCache(): Promise<void>
  preloadBaseModels(opts?: Task): Promise<void>
  listModels(filters?: {
    group?: string
    collection?: string
    query?: string
  }): Promise<Voice[]>
  getCollections(): Promise<{ name: string; ids: string[] }[]>
  setCollection(name: string, ids: string[] | null): Promise<unknown>
  importLocalModel(
    files: File[],
    opts?: { modelId?: string; rate?: number; encoder?: string },
  ): Promise<{ id: string } | undefined>
  exportModelPackage(id: string): Promise<Blob>
  getPreviewAudio(id: string, opts?: Task): Promise<Blob>
  setPreviewAudio(id: string, input: AudioBuffer, opts?: Task): Promise<void>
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
  computeAutoParameters(
    input: AudioBuffer,
    id: string,
    opts?: Options,
  ): Promise<Recommendation>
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
