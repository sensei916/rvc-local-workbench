import { check, type Track } from '../dsp'
import { quantizer } from './wave'
import type { Progress } from '../store'
// RFC 9639. Independent channels, 24-bit signed samples, fixed order 2,
// Rice partitions or a verbatim subframe when prediction would cost more.
// Integer conversion is shared with PCM24 so decoded samples are comparable.
const block = 4096
const crcTable = Uint16Array.from({ length: 256 }, (_, i) => {
  let v = i << 8
  for (let j = 0; j < 8; j++) v = (v << 1) ^ (v & 0x8000 ? 0x8005 : 0)
  return v & 0xffff
})
function headerCrc(bytes: Uint8Array) {
  let v = 0
  for (const x of bytes) {
    v ^= x
    for (let i = 0; i < 8; i++) v = (v << 1) ^ (v & 128 ? 7 : 0)
  }
  return v & 255
}
function frameCrc(bytes: Uint8Array) {
  let v = 0
  for (const x of bytes) v = ((v << 8) ^ crcTable[(v >>> 8) ^ x]) & 65535
  return v
}
function numberBytes(n: number) {
  if (n < 0x80) return [n]
  if (n < 0x800) return [0xc0 | (n >>> 6), 0x80 | (n & 63)]
  if (n < 0x10000) return [0xe0 | (n >>> 12), 0x80 | ((n >>> 6) & 63), 0x80 | (n & 63)]
  if (n < 0x200000)
    return [0xf0 | (n >>> 18), 0x80 | ((n >>> 12) & 63), 0x80 | ((n >>> 6) & 63), 0x80 | (n & 63)]
  throw Error('FLAC NUMBER')
}
class Writer {
  data: Uint8Array<ArrayBuffer>
  cursor = 0
  constructor(bytes: number) {
    this.data = new Uint8Array(bytes)
  }
  write(value: number, bits: number) {
    while (bits > 0) {
      const room = 8 - (this.cursor & 7),
        take = Math.min(room, bits)
      this.data[this.cursor >>> 3] |=
        ((value >>> (bits - take)) & ((1 << take) - 1)) << (room - take)
      this.cursor += take
      bits -= take
    }
  }
}
function channelFrame(w: Writer, x: Int32Array, n: number, scratch: Uint32Array) {
  let sum = 0
  for (let i = 2; i < n; i++) {
    const r = x[i] - 2 * x[i - 1] + x[i - 2]
    const u = (r << 1) ^ (r >> 31)
    sum += u
    scratch[i] = u
  }
  const k = Math.max(0, Math.min(30, Math.floor(Math.log2(Math.max(1, sum / Math.max(1, n - 2))))))
  let cost = 48 + 11 + (n - 2) * (1 + k)
  for (let i = 2; i < n; i++) cost += scratch[i] >>> k
  if (n < 3 || cost >= n * 24) {
    w.write(2, 8)
    for (let i = 0; i < n; i++) w.write(x[i], 24)
    return
  }
  w.write(20, 8)
  w.write(x[0], 24)
  w.write(x[1], 24)
  w.write(1, 2)
  w.write(0, 4)
  w.write(k, 5)
  for (let i = 2; i < n; i++) {
    const v = scratch[i]
    w.cursor += v >>> k
    w.write(1, 1)
    w.write(v, k)
  }
}
export function flac({ rate, channels }: Track, report: Progress) {
  const count = channels.length,
    n = channels[0]?.length
  if (
    !Number.isSafeInteger(rate) ||
    rate < 8000 ||
    rate > 192000 ||
    count < 1 ||
    count > 2 ||
    !n ||
    channels.some((c) => check(c).length !== n)
  )
    throw Error('FLAC INPUT')
  const enc = flacEncoder(rate, count, n, report)
  enc.push(channels)
  return enc.finish()
}
export function flacEncoder(rate: number, count: number, n: number, report: Progress) {
  const info = new Uint8Array(42),
    view = new DataView(info.buffer)
  info.set([102, 76, 97, 67, 128, 0, 0, 34])
  view.setUint16(8, block)
  view.setUint16(10, block)
  view.setBigUint64(
    18,
    (BigInt(rate) << 44n) | (BigInt(count - 1) << 41n) | (23n << 36n) | BigInt(n),
  )
  // STREAMINFO permits unknown frame sizes and an unset whole-stream MD5.
  // Both mandatory frame CRCs are always computed.
  const parts: Blob[] = [new Blob([info])]
  const q = quantizer(24, true),
    pcm = Array.from({ length: count }, () => new Int32Array(block)),
    residual = new Uint32Array(block)
  let index = 0,
    processed = 0
  return {
    push(channels: Float32Array[]) {
      const size = channels[0]?.length
      if (
        !size ||
        channels.length !== count ||
        channels.some((c) => check(c).length !== size) ||
        processed + size > n ||
        (size % block !== 0 && processed + size !== n)
      )
        throw Error('FLAC INPUT')
      for (let offset = 0; offset < size; offset += block, index++) {
        const length = Math.min(block, size - offset)
        for (let i = 0; i < length; i++)
          for (let c = 0; c < count; c++) pcm[c][i] = q(channels[c][offset + i])
        const w = new Writer(length * count * 3 + 80)
        // Give packet-only readers the sample rate too. Code 0 falls back
        // to STREAMINFO only for unusual rates that cannot fit either field.
        const code = rate <= 65535 ? 13 : rate % 10 === 0 ? 14 : 0
        const clock = code === 14 ? rate / 10 : rate
        const head = [
          255,
          248,
          112 | code,
          ((count - 1) << 4) | 12,
          ...numberBytes(index),
          (length - 1) >>> 8,
          (length - 1) & 255,
          ...(code ? [clock >>> 8, clock & 255] : []),
        ]
        w.data.set(head)
        w.data[head.length] = headerCrc(w.data.subarray(0, head.length))
        w.cursor = (head.length + 1) * 8
        for (const x of pcm) channelFrame(w, x, length, residual)
        const bytes = Math.ceil(w.cursor / 8)
        if (bytes + 2 > w.data.length) throw Error('FLAC FRAME')
        const crc = frameCrc(w.data.subarray(0, bytes))
        w.data[bytes] = crc >>> 8
        w.data[bytes + 1] = crc & 255
        parts.push(new Blob([w.data.subarray(0, bytes + 2)]))
        if (index % 16 === 0) report('export', (processed + offset + length) / n, 'FLAC 24')
      }
      processed += size
    },
    finish() {
      if (processed !== n) throw Error('FLAC LENGTH')
      return new Blob(parts, { type: 'audio/flac' })
    },
  }
}
