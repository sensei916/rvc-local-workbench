import {
  AudioSample,
  AudioSampleSource,
  CanvasSource,
  Mp4OutputFormat,
  WebMOutputFormat,
  OggOutputFormat,
  Output,
  StreamTarget,
  Quality,
  canEncodeVideo,
  canEncodeAudio,
  type StreamTargetChunk,
} from 'mediabunny'
import { events, run, type Task } from './worker'
import type { Track } from '../dsp'
import type { MediaSupport } from '../../contracts/engine'
type Format = 'webm' | 'mp4' | 'opus'
type Device = { vp8: boolean; vp9: boolean; avc: boolean; opus: boolean; aac: boolean }
const fps = 12
const rate = 48000
const tests = new Map<string, Promise<Device>>()
async function probe(width: number, height: number, numberOfChannels: number) {
  const key = width + 'x' + height + 'x' + numberOfChannels
  if (!tests.has(key)) {
    const video = (codec: 'vp8' | 'vp9' | 'avc') =>
      canEncodeVideo(codec, {
        width,
        height,
        frameRate: fps,
        quality: new Quality({ bitrate: 2800000 }),
      }).catch(() => false)
    const audio = (codec: 'opus' | 'aac') =>
      canEncodeAudio(codec, {
        sampleRate: rate,
        numberOfChannels,
        quality: new Quality({ bitrate: 256000 }),
      }).catch(() => false)
    tests.set(
      key,
      Promise.all([video('vp8'), video('vp9'), video('avc'), audio('opus'), audio('aac')]).then(
        ([vp8, vp9, avc, opus, aac]) => ({ vp8, vp9, avc, opus, aac }),
      ),
    )
  }
  return tests.get(key)!
}
function pair(d: Device, type: Format) {
  const audio = type === 'mp4' && d.aac ? 'aac' : d.opus ? 'opus' : null
  const video =
    type === 'mp4' && d.avc ? 'avc' : type === 'webm' && d.vp8 ? 'vp8' : d.vp9 ? 'vp9' : null
  if (!audio || (!video && type !== 'opus')) return
  return { audio, video } as const
}
export async function capabilities(
  width = 1280,
  height = 720,
  channels = 2,
): Promise<MediaSupport> {
  const d = await probe(width, height, channels)
  const result: MediaSupport = { flac: 'PCM24 · TPDF' }
  for (const key of ['mp4', 'webm', 'opus'] as const) {
    const found = pair(d, key)
    if (found)
      result[key] =
        key === 'opus'
          ? 'Ogg · 48 kHz'
          : (found.video === 'avc' ? 'H.264' : found.video?.toUpperCase()) +
            ' + ' +
            found.audio.toUpperCase() +
            ' · 48 kHz'
  }
  return result
}
// Random-access muxer writes are collected as bounded pages. Header fixups
// do not require a second full-file buffer. No disk or network destination.
function outputPages() {
  const size = 512 * 1024,
    pages: Uint8Array<ArrayBuffer>[] = []
  let length = 0
  const target = new StreamTarget(
    new WritableStream<StreamTargetChunk>({
      write({ position, data }) {
        if (position < 0 || position + data.length > 1536 * 1024 * 1024) throw Error('CODEC SIZE')
        length = Math.max(length, position + data.length)
        let cursor = 0
        while (cursor < data.length) {
          const offset = position % size,
            id = Math.floor(position / size)
          const page = (pages[id] ??= new Uint8Array(size))
          const n = Math.min(size - offset, data.length - cursor)
          page.set(data.subarray(cursor, cursor + n), offset)
          position += n
          cursor += n
        }
      },
    }),
  )
  return {
    target,
    finish: (mime: string) => {
      if (!length) throw Error('CODEC EMPTY')
      const parts: Blob[] = []
      for (let i = 0; i < pages.length; i++)
        parts.push(new Blob([pages[i].subarray(0, Math.min(size, length - i * size))]))
      pages.length = 0
      return new Blob(parts, { type: mime })
    },
  }
}
export async function encode(
  input: Track,
  type: Format,
  opts: Task = {},
  canvas?: HTMLCanvasElement,
  draw?: (time: number) => void,
) {
  const signal = opts.signal,
    emit = events(opts)
  signal?.throwIfAborted()
  const channels = input.channels.length
  const profile = pair(await probe(canvas?.width ?? 1280, canvas?.height ?? 720, channels), type)
  if (!profile) throw Error('UNSUPPORTED CODEC · ' + type)
  const source =
    input.rate === rate
      ? input
      : await run<Track>({ kind: 'codec-rate', input, rate }, emit, signal)
  const frames = source.channels[0].length,
    period = canvas ? rate / fps : rate / 2
  const pages = outputPages()
  const format =
    type === 'opus'
      ? new OggOutputFormat()
      : type === 'mp4'
        ? new Mp4OutputFormat({ fastStart: false })
        : new WebMOutputFormat()
  const output = new Output({ format, target: pages.target })
  const audio = new AudioSampleSource({
    codec: profile.audio,
    quality: new Quality({ bitrate: 256000 }),
  })
  output.addAudioTrack(audio)
  const video =
    canvas && profile.video
      ? new CanvasSource(canvas, {
          codec: profile.video,
          quality: new Quality({ bitrate: 2800000 }),
          keyFrameInterval: 2,
        })
      : null
  if (video) output.addVideoTrack(video)
  if (type !== 'opus' && !video) throw Error('VIDEO CANVAS')
  const abort = () => {
    if (output.state === 'started') void output.cancel().catch(() => {})
  }
  signal?.addEventListener('abort', abort, { once: true })
  try {
    await output.start()
    for (let start = 0; start < frames; start += period) {
      signal?.throwIfAborted()
      const count = Math.min(period, frames - start),
        seconds = start / rate
      const data = new Float32Array(count * channels)
      source.channels.forEach((x, i) => data.set(x.subarray(start, start + count), i * count))
      const sample = new AudioSample({
        format: 'f32-planar',
        sampleRate: rate,
        numberOfChannels: channels,
        timestamp: seconds,
        data,
      })
      try {
        draw?.(seconds)
        await Promise.all([audio.add(sample), video?.add(seconds, count / rate)])
      } finally {
        sample.close()
      }
      emit('export', (start + count) / frames, type)
      if (start % (period * 5) === 0) await new Promise((resolve) => setTimeout(resolve, 0))
    }
    signal?.throwIfAborted()
    audio.close()
    video?.close()
    await output.finalize()
    signal?.throwIfAborted()
    const blob = pages.finish(type === 'opus' ? 'audio/ogg' : format.mimeType)
    emit('done', 1, type)
    return blob
  } catch (e) {
    abort()
    signal?.throwIfAborted()
    throw e
  } finally {
    signal?.removeEventListener('abort', abort)
  }
}
