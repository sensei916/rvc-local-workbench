import { ChunkedPCMStore } from '../../projects/pcm'
import { resample, type Track } from '../dsp'
import { flacEncoder } from './flac'
import { stageKey } from '../../jobs/renderGraph'
import { cacheGet, cachePut } from '../../projects/store'
import { shaBlob } from '../../projects/files'
import type { Progress } from '../store'
import type { Source } from '../../timeline/model'

export class StreamingDelivery {
  readonly frames: number
  constructor(
    readonly input: ChunkedPCMStore,
    readonly rate = input.source.rate,
  ) {
    this.frames = Math.max(1, Math.round((input.source.length * rate) / input.source.rate))
  }
  async read(start: number, until: number): Promise<Track> {
    const { rate, length } = this.input.source
    if (rate === this.rate) return this.input.read(start, until)
    const radius = Math.ceil(24 / Math.min(1, this.rate / rate))
    const a = Math.max(0, Math.floor((start * rate) / this.rate) - radius)
    const b = Math.min(length, Math.ceil((until * rate) / this.rate) + radius)
    const input = await this.input.read(a, b)
    return {
      rate: this.rate,
      channels: input.channels.map((x) => resample(x, rate, this.rate, until - start, start, a)),
    }
  }
}
export async function streamEncoded(s: Source, type: 'flac' | 'mp3', report: Progress) {
  const rate = type === 'mp3' && ![32000, 44100, 48000].includes(s.rate) ? 48000 : s.rate
  const key =
    'encode/' +
    (await stageKey(
      'encoding',
      [s.id],
      { type, channels: s.channels, settings: type === 'mp3' ? 'lame320' : 'flac24-tpdf' },
      rate,
    ))
  const old = await cacheGet<{ blob: Blob; sha: string }>(key)
  if (old?.blob && old.sha === (await shaBlob(old.blob))) {
    report('export', 1, 'cache · ' + type)
    return old.blob
  }
  const reader = await ChunkedPCMStore.open(s)
  let blob: Blob
  if (type === 'flac') {
    const encoder = flacEncoder(rate, s.channels, s.length, report)
    for await (const t of reader.blocks()) encoder.push(t.channels)
    blob = encoder.finish()
  } else {
    const { Mp3Encoder } = await import('@breezystack/lamejs')
    const enc = new Mp3Encoder(s.channels, rate, 320)
    const stage = new StreamingDelivery(reader, rate),
      parts: Blob[] = []
    const size = 1152 * 36
    for (let i = 0; i < stage.frames; i += size) {
      const stop = Math.min(stage.frames, i + size)
      const { channels } = await stage.read(i, stop)
      const samples = channels.map((ch) =>
        Int16Array.from(ch, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)),
      )
      const out: Uint8Array<ArrayBuffer>[] = []
      for (let k = 0; k < stop - i; k += 1152)
        out.push(
          enc
            .encodeBuffer(samples[0].subarray(k, k + 1152), samples[1]?.subarray(k, k + 1152))
            .slice(),
        )
      parts.push(new Blob(out))
      report('export', stop / stage.frames, 'MP3 320')
    }
    parts.push(new Blob([enc.flush().slice()]))
    blob = new Blob(parts, { type: 'audio/mpeg' })
  }
  if (blob.size < 16 * 1024 * 1024)
    await cachePut(key, { blob, sha: await shaBlob(blob) }, blob.size)
  return blob
}
export async function artworkEnvelope(s: Source, bars = 270) {
  const values = new Float32Array(bars)
  const reader = await ChunkedPCMStore.open(s)
  let offset = 0
  for await (const block of reader.blocks()) {
    for (const x of block.channels)
      for (let i = 0; i < x.length; i++) {
        const b = Math.floor(((offset + i) * bars) / s.length)
        values[b] = Math.max(values[b], Math.abs(x[i]))
      }
    offset += block.channels[0].length
  }
  return values
}
