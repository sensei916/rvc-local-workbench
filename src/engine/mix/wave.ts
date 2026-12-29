import { check, type Track } from '../dsp'
type Bits = 16 | 24 | 32
export function wavHeader(rate: number, count: number, n: number, bits: Bits) {
  const stride = bits / 8,
    bytes = n * count * stride
  if (
    !Number.isInteger(rate) ||
    rate < 8000 ||
    rate > 192000 ||
    ![1, 2].includes(count) ||
    !Number.isSafeInteger(n) ||
    n <= 0 ||
    bytes > 4294967240 ||
    ![16, 24, 32].includes(bits)
  )
    throw Error('WAV')
  const data = new ArrayBuffer(44),
    v = new DataView(data)
  const str = (i: number, s: string) => {
    for (let k = 0; k < s.length; k++) v.setUint8(i + k, s.charCodeAt(k))
  }
  str(0, 'RIFF')
  v.setUint32(4, 36 + bytes, true)
  str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, bits === 32 ? 3 : 1, true)
  v.setUint16(22, count, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * count * stride, true)
  v.setUint16(32, count * stride, true)
  v.setUint16(34, bits, true)
  str(36, 'data')
  v.setUint32(40, bytes, true)
  return data
}
export function quantizer(bits: Bits, dither: boolean) {
  let seed = 0x31f42b13
  const rnd = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
  const scale = 2 ** (bits - 1)
  return (v: number) =>
    Math.min(
      scale - 1,
      Math.max(-scale, Math.round(v * scale + (dither && v !== 0 ? rnd() - rnd() : 0))),
    )
}
// 64k-frame blocks cap transient memory. Fixed-seed TPDF dithering is only for integer export.
export function wav({ rate, channels }: Track, bits: Bits = 32, dither = bits !== 32) {
  const n = channels[0].length,
    stride = bits / 8
  if (channels.some((x) => check(x).length !== n)) throw Error('WAV CHANNELS')
  const chunks: BlobPart[] = [wavHeader(rate, channels.length, n, bits)]
  const quantize = quantizer(bits, dither)
  for (let from = 0; from < n; from += 65536) {
    const until = Math.min(from + 65536, n)
    const data = new ArrayBuffer((until - from) * channels.length * stride)
    const v = new DataView(data)
    let k = 0
    for (let i = from; i < until; i++) {
      for (const x of channels) {
        if (bits === 32) v.setFloat32(k, x[i], true)
        else {
          const value = quantize(x[i])
          if (bits === 16) v.setInt16(k, value, true)
          else {
            v.setUint8(k, value & 255)
            v.setUint8(k + 1, (value >> 8) & 255)
            v.setUint8(k + 2, (value >> 16) & 255)
          }
        }
        k += stride
      }
    }
    chunks.push(new Blob([data]))
  }
  return new Blob(chunks, { type: 'audio/wav' })
}
export function readNative(bytes: ArrayBuffer): Track {
  if (bytes.byteLength < 48) throw Error('NATIVE LENGTH')
  const v = new DataView(bytes),
    rate = v.getUint32(24, true),
    count = v.getUint16(22, true)
  const length = (bytes.byteLength - 44) / (4 * count)
  const head = new Uint8Array(wavHeader(rate, count, length, 32))
  if (!head.every((x, i) => x === v.getUint8(i))) throw Error('NATIVE HEADER')
  const channels = Array.from({ length: count }, (_, c) => {
    const x = new Float32Array(length)
    for (let i = 0; i < length; i++) x[i] = v.getFloat32(44 + (i * count + c) * 4, true)
    return check(x)
  })
  return { rate, channels }
}
