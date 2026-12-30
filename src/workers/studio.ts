import { run, events, type Task } from '../engine/runtime/worker'
import { track, audioBuffer } from '../engine/runtime/buffers'
import type { Source, Session, Project, NativeResult, Meter } from '../timeline/model'
import type { Summary, Peaks } from '../engine/analysis/contour'
import { verifiedBlob } from '../projects/files'
import type { Track } from '../engine/dsp'
const task = <T>(action: string, args: Record<string, unknown>, opts: Task = {}) =>
  run<T>({ kind: 'studio', action, ...args }, events(opts), opts.signal)
// Large checksums run off the UI thread. One worker validates all stems in
// sequence, so cancellation interrupts the digest even inside a long file.
export async function verifyWaves(sources: Source[], opts: Task = {}): Promise<Blob[]> {
  opts.signal?.throwIfAborted()
  if (
    typeof Worker !== 'undefined' &&
    sources.reduce((n, s) => n + 44 + s.channels * s.length * 4, 0) > 2 ** 21
  )
    return task<Blob[]>('verify-waves', { sources }, opts)
  const files: Blob[] = []
  for (const source of sources) {
    opts.signal?.throwIfAborted()
    const file = await verifiedBlob(source.id)
    if (file.size !== 44 + source.channels * source.length * 4) throw Error('ASSET LENGTH')
    files.push(file)
  }
  opts.signal?.throwIfAborted()
  return files
}
export const encodedFile = (source: Source, codec: 'mp3' | 'flac', opts?: Task) =>
  task<Blob>('encode-file', { source, codec }, opts)
export const artwork = (source: Source, opts?: Task) =>
  task<Float32Array>('artwork', { source }, opts)
export const importWave = (file: Blob, name: string, opts?: Task) =>
  task<Source | undefined>('wave', { file, name }, opts)
export const integerWave = (source: Source, bits: 16 | 24, dither: boolean, opts?: Task) =>
  task<Blob>('integer', { source, bits, dither }, opts)
export const readExcerpt = async (source: Source, from: number, until: number, opts?: Task) =>
  audioBuffer(await task<Track>('excerpt', { source, from, until }, opts))
export const putAudio = (
  audio: AudioBuffer | Track,
  name: string,
  category: Source['kind'],
  opts?: Task,
) => task<Source>('store', { input: track(audio), name, category }, opts)
export const readAudio = async (s: Source, opts?: Task) =>
  audioBuffer(await task<Track>('read', { source: s }, opts))
export const analyzeSource = (s: Source, opts?: Task) =>
  task<Summary>('analysis', { source: s }, opts)
export const viewPeaks = (s: Source, from: number, until: number, span: number, opts?: Task) =>
  task<Peaks>('peaks', { source: s, from, until, span }, opts)
export const importZip = (file: Blob, opts?: Task) => task<Session>('open', { file }, opts)
export const projectZip = (session: Session, opts?: Task) => task<Blob>('save', { session }, opts)
export const exportStems = (session: Session, opts?: Task) => task<Blob>('stems', { session }, opts)
export const draftSource = (project: Project, opts?: Task) =>
  task<Source>('monitor-source', { project }, opts)
export const draftAudio = async (project: Project, opts?: Task) =>
  audioBuffer(await task<Track>('monitor', { project }, opts))
export const mixDown = (project: Project, results: Record<string, NativeResult>, opts?: Task) =>
  task<{
    master: Source
    stems: Source[]
    meter: Meter
    graph: import('../jobs/renderGraph').GraphLog[]
  }>('mix', { project, results }, opts)
export const joinNative = (
  slices: import('../engine/mix/stitch').Slice[],
  length: number,
  name: string,
  opts?: Task,
) => task<{ vocal: Source; backing?: Source }>('join', { slices, length, name }, opts)
export const storeNative = (
  vocal: Float32Array,
  back: Float32Array[],
  rate: number,
  name: string,
  opts?: Task,
) => task<{ vocal: Source; backing?: Source }>('native', { vocal, back, rate, name }, opts)
export const matchLevels = (input: AudioBuffer[], opts?: Task) =>
  task<Track[]>('match', { inputs: input.map(track) }, opts).then((arr) => arr.map(audioBuffer))
export const batchZip = (
  items: { name: string; id: string; title: string; rate: number; frames: number }[],
  opts?: Task,
) => task<Blob>('batch', { items }, opts)
