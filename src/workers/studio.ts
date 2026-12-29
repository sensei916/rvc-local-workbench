import { run, events, type Task } from '../engine/runtime/worker'
import { track, audioBuffer } from '../engine/runtime/media'
import type { Source, Session, Project, NativeResult, Meter } from '../timeline/model'
import type { Summary, Peaks } from '../engine/analysis/contour'
import type { Track } from '../engine/dsp'
const task = <T>(action: string, args: Record<string, unknown>, opts: Task = {}) =>
  run<T>({ kind: 'studio', action, ...args }, events(opts), opts.signal)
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
export const draftAudio = async (project: Project, opts?: Task) =>
  audioBuffer(await task<Track>('monitor', { project }, opts))
export const mixDown = (project: Project, results: Record<string, NativeResult>, opts?: Task) =>
  task<{ master: Source; stems: Source[]; meter: Meter }>('mix', { project, results }, opts)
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
