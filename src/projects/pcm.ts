import { sha256 } from '@noble/hashes/sha2.js'
import { sha } from '../engine/assets/download'
import { check, type Track } from '../engine/dsp'
import { quantizer, wavHeader } from '../engine/mix/wave'
import { validSource, type Source } from '../timeline/model'
import { blockFrames, blockSink, commitBlob, hex, loadBlob, shaBlob, slotOf } from './files'
import type { Progress } from '../engine/store'
type Format = Pick<Source, 'rate' | 'channels' | 'length'>
type Bits = 16 | 24 | 32
const sizeOf = (s: Format) => 44 + s.channels * 4 * s.length
export async function checkNative(blob: Blob, s: Format) {
  const header = new Uint8Array(await blob.slice(0, 44).arrayBuffer())
  if (
    blob.size !== sizeOf(s) ||
    !new Uint8Array(wavHeader(s.rate, s.channels, s.length, 32)).every((v, i) => header[i] === v)
  )
    throw Error('ASSET FORMAT')
}
export function interleave(ch: Float32Array[], bits: Bits = 32, q = quantizer(bits, bits !== 32)) {
  const n = ch[0]?.length,
    bytes = bits / 8
  if (!n || ![1, 2].includes(ch.length) || ch.some((x) => x.length !== n))
    throw Error('PCM CHANNELS')
  const buffer = new ArrayBuffer(n * ch.length * bytes),
    v = new DataView(buffer)
  let pos = 0
  for (let i = 0; i < n; i++)
    for (const x of ch) {
      const value = x[i]
      if (!Number.isFinite(value)) throw Error('PCM NOT FINITE')
      if (bits === 32) v.setFloat32(pos, value, true)
      else if (bits === 16) v.setInt16(pos, q(value), true)
      else {
        const w = q(value)
        v.setUint8(pos, w & 255)
        v.setUint8(pos + 1, (w >> 8) & 255)
        v.setUint8(pos + 2, (w >> 16) & 255)
      }
      pos += bytes
    }
  return buffer
}

export class ChunkedPCMStore {
  private page = -1
  private previous?: ArrayBuffer
  private constructor(
    readonly source: Source,
    readonly blob: Blob,
    private readonly hashes?: string[],
  ) {}
  static async open(s: Source) {
    validSource(s)
    const slot = await slotOf(s.id),
      blob = await loadBlob(s.id, slot)
    await checkNative(blob, s)
    if (slot.pageHashes?.length !== Math.ceil(s.length / blockFrames)) {
      if ((await shaBlob(blob)) !== s.id) throw Error('ASSET SHA-256')
      return new ChunkedPCMStore(s, blob)
    }
    return new ChunkedPCMStore(s, blob, slot.pageHashes)
  }
  static async write(
    fmt: Format,
    name: string,
    kind: Source['kind'],
    blocks: AsyncIterable<Float32Array[]> | Iterable<Float32Array[]>,
    step?: (ratio: number) => void,
  ): Promise<Source> {
    const { rate, channels, length } = fmt
    const out: Source = {
      id: '0'.repeat(64),
      name: name.replace(/[\x00-\x1f]/g, ' ').slice(0, 200),
      length,
      rate,
      channels,
      kind,
      created: Date.now(),
    }
    validSource(out)
    const sink = await blockSink(sizeOf(fmt)),
      h = sha256.create(),
      pages: string[] = []
    try {
      const header = wavHeader(rate, channels, length, 32)
      h.update(new Uint8Array(header))
      await sink.append(header)
      let done = 0
      for await (const ch of blocks) {
        if (ch.length !== channels || ch[0].length !== Math.min(length - done, blockFrames))
          throw Error('PCM BLOCK LENGTH')
        const bytes = interleave(ch)
        h.update(new Uint8Array(bytes))
        const [pageHash] = await Promise.all([sha(bytes), sink.append(bytes)])
        pages.push(pageHash)
        done += ch[0].length
        step?.(done / length)
      }
      if (done !== length) throw Error('PCM TRUNCATED')
      out.id = hex(h.digest())
      const payload = await sink.seal()
      await commitBlob(
        out.id,
        payload,
        ['input', 'recording', 'signal', 'tts'].includes(kind),
        pages,
      )
      return out
    } catch (e) {
      await sink.discard()
      throw e
    }
  }
  private async get(p: number) {
    if (p === this.page && this.previous) return this.previous
    const stride = 4 * this.source.channels * blockFrames
    const bytes = await this.blob.slice(44 + p * stride, 44 + (p + 1) * stride).arrayBuffer()
    if (this.hashes && (await sha(bytes)) !== this.hashes[p])
      throw Error('ASSET SHA-256 · page ' + p)
    this.page = p
    this.previous = bytes
    return bytes
  }
  async read(from = 0, until = this.source.length): Promise<Track> {
    const s = this.source
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(until) ||
      from < 0 ||
      from >= until ||
      until > s.length
    )
      throw Error('PCM RANGE')
    const channels = Array.from({ length: s.channels }, () => new Float32Array(until - from))
    for (let pos = from; pos < until;) {
      const page = Math.floor(pos / blockFrames)
      const data = new DataView(await this.get(page))
      const a = pos - page * blockFrames
      const count = Math.min(until - pos, blockFrames - a)
      for (let k = 0; k < channels.length; k++) {
        const chan = channels[k]
        for (let j = 0; j < count; j++)
          chan[pos - from + j] = data.getFloat32(((j + a) * s.channels + k) * 4, true)
      }
      pos += count
    }
    channels.forEach(check)
    return { rate: s.rate, channels }
  }
  async *blocks(from = 0, until = this.source.length) {
    for (let i = from; i < until; i += blockFrames)
      yield await this.read(i, Math.min(i + blockFrames, until))
  }
  async integer(bits: 16 | 24, on?: Progress, dither = true) {
    const s = this.source,
      q = quantizer(bits, dither)
    const out = await blockSink(44 + s.channels * s.length * (bits / 8))
    try {
      await out.append(wavHeader(s.rate, s.channels, s.length, bits))
      let n = 0
      for await (const t of this.blocks()) {
        await out.append(interleave(t.channels, bits, q))
        on?.('export', (n += t.channels[0].length) / s.length, 'PCM ' + bits)
      }
      const payload = await out.seal()
      return payload.blob.slice(0, payload.blob.size, 'audio/wav')
    } catch (e) {
      await out.discard()
      throw e
    }
  }
}
export async function persistTrack(t: Track, name: string, kind: Source['kind'] = 'input') {
  const length = t.channels[0]?.length
  if (!length || t.channels.some((x) => x.length !== length)) throw Error('PCM LENGTH')
  function* chunks() {
    for (let i = 0; i < length; i += blockFrames)
      yield t.channels.map((x) => x.subarray(i, i + blockFrames))
  }
  return ChunkedPCMStore.write(
    { rate: t.rate, length, channels: t.channels.length },
    name,
    kind,
    chunks(),
  )
}
export async function loadTrack(s: Source, from = 0, until = s.length) {
  return (await ChunkedPCMStore.open(s)).read(from, until)
}

// RIFF PCM/IEEE float (including extensible) is decoded in its own clock.
// Other codecs are deliberately delegated to the bounded Web Audio path.
export async function decodeWave(
  file: Blob,
  name: string,
  on?: Progress,
): Promise<Source | undefined> {
  const view = async (p: number, n: number) =>
    new DataView(await file.slice(p, p + n).arrayBuffer())
  const head = await view(0, 12)
  if (
    head.byteLength !== 12 ||
    head.getUint32(0) !== 0x52494646 ||
    head.getUint32(8) !== 0x57415645
  )
    return
  const limit = head.getUint32(4, true) + 8
  if (limit > file.size || limit < 36) throw Error('AUDIO WAV TRUNCATED')
  let fmt: DataView | undefined,
    offset = 0,
    size = 0,
    count = 0
  for (let pos = 12; pos + 8 <= limit;) {
    const part = await view(pos, 8),
      key = part.getUint32(0),
      len = part.getUint32(4, true)
    if (++count > 2048 || pos + 8 + len > limit) throw Error('AUDIO WAV CHUNKS')
    if (key === 0x666d7420) {
      if (fmt || len < 16) throw Error('AUDIO WAV FMT')
      fmt = await view(pos + 8, Math.min(len, 40))
    } else if (key === 0x64617461) {
      if (offset) throw Error('AUDIO WAV MULTIPLE DATA')
      offset = pos + 8
      size = len
    }
    pos += 8 + len + (len & 1)
  }
  if (!fmt || !offset || !size) throw Error('AUDIO WAV EMPTY')
  let code = fmt.getUint16(0, true)
  if (code === 65534) {
    if (fmt.byteLength < 40 || fmt.getUint16(16, true) < 22) throw Error('AUDIO WAV EXTENSION')
    if (
      fmt.getUint32(28) !== 0x00001000 ||
      fmt.getUint32(32) !== 0x800000aa ||
      fmt.getUint32(36) !== 0x00389b71
    )
      return
    code = fmt.getUint32(24, true)
  }
  if (code !== 1 && code !== 3) return
  const rate = fmt.getUint32(4, true),
    channels = fmt.getUint16(2, true),
    stride = fmt.getUint16(12, true),
    bits = fmt.getUint16(14, true)
  if (channels < 1 || channels > 2) throw Error('CHANNELS')
  if (
    rate < 8000 ||
    rate > 192000 ||
    stride !== (bits / 8) * channels ||
    !(code === 3 ? [32, 64] : [8, 16, 24, 32]).includes(bits) ||
    size % stride ||
    fmt.getUint32(8, true) !== stride * rate
  )
    throw Error('AUDIO WAV FORMAT')
  const length = size / stride
  if (length * channels > 192000000 || length > rate * 14400) throw Error('AUDIO LIMIT')
  async function* chunks() {
    for (let n = 0; n < length; n += blockFrames) {
      const frames = Math.min(length - n, blockFrames),
        v = await view(offset + n * stride, frames * stride)
      const block = Array.from({ length: channels }, () => new Float32Array(frames))
      for (let i = 0, j = 0; i < frames; i++)
        for (const x of block) {
          x[i] =
            code === 3
              ? bits === 64
                ? v.getFloat64(j, true)
                : v.getFloat32(j, true)
              : bits === 32
                ? v.getInt32(j, true) / 2147483648
                : bits === 24
                  ? ((v.getInt8(j + 2) << 16) | v.getUint16(j, true)) / 8388608
                  : bits === 16
                    ? v.getInt16(j, true) / 32768
                    : (v.getUint8(j) - 128) / 128
          j += bits / 8
        }
      yield block
    }
  }
  return ChunkedPCMStore.write({ rate, channels, length }, name, 'input', chunks(), (v) =>
    on?.('input', v, name, Math.floor(size * v), size),
  )
}
