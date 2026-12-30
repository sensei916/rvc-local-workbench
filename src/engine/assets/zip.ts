import { inflateSync } from 'fflate'
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i
  for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  return c >>> 0
})
export function crc(bytes: Uint8Array, prior = 0) {
  let c = prior ^ 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = (c >>> 8) ^ table[(c ^ bytes[i]) & 255]
  return (c ^ 0xffffffff) >>> 0
}
type Limits = { bytes: number; files: number; allow: (name: string) => number }
const utf8 = new TextDecoder('utf-8', { fatal: true })
export function checkedZip(raw: Uint8Array, limits: Limits) {
  if (raw.length < 22 || raw.length > limits.bytes + 1024 * 1024) throw Error('ZIP SIZE')
  const view = new DataView(raw.buffer, raw.byteOffset, raw.length)
  const u16 = (p: number) => view.getUint16(p, true),
    u32 = (p: number) => view.getUint32(p, true)
  const end = raw.length - 22
  if (u32(end) !== 0x06054b50 || u16(end + 4) || u16(end + 6) || u16(end + 20))
    throw Error('ZIP FORMAT')
  const count = u16(end + 10),
    start = u32(end + 16)
  if (count < 1 || count > limits.files || count !== u16(end + 8) || start + u32(end + 12) !== end)
    throw Error('ZIP COUNT')
  const entries = new Map<
    string,
    { offset: number; size: number; packed: number; method: number; crc: number }
  >()
  let p = start,
    total = 0
  const intervals: [number, number][] = []
  for (let i = 0; i < count; i++) {
    if (p + 46 > end || u32(p) !== 0x02014b50) throw Error('ZIP DIRECTORY')
    const flags = u16(p + 8),
      method = u16(p + 10),
      packed = u32(p + 20),
      size = u32(p + 24),
      n = u16(p + 28),
      local = u32(p + 42)
    if (
      flags & ~0x806 ||
      ![0, 8].includes(method) ||
      u16(p + 34) ||
      n > 200 ||
      !n ||
      p + 46 + n > end ||
      local + 30 > start ||
      ((u32(p + 38) >>> 16) & 0xf000) === 0xa000
    )
      throw Error('ZIP ENTRY')
    const name = utf8.decode(raw.subarray(p + 46, p + 46 + n))
    if (!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.[A-Za-z0-9]+$/.test(name) || entries.has(name))
      throw Error('ZIP PATH')
    const cap = limits.allow(name)
    if (
      !cap ||
      !size ||
      size > cap ||
      (total += size) > limits.bytes ||
      !packed ||
      size > Math.max(1048576, packed * 250)
    )
      throw Error('ZIP SIZE · ' + name)
    if (
      u32(local) !== 0x04034b50 ||
      u16(local + 6) !== flags ||
      u16(local + 8) !== method ||
      u32(local + 14) !== u32(p + 16) ||
      u32(local + 18) !== packed ||
      u32(local + 22) !== size ||
      u16(local + 26) !== n ||
      utf8.decode(raw.subarray(local + 30, local + 30 + n)) !== name
    )
      throw Error('ZIP HEADER')
    const offset = local + 30 + n + u16(local + 28)
    if (offset + packed > start || intervals.some(([a, b]) => local < b && offset + packed > a))
      throw Error('ZIP BOUNDS')
    intervals.push([local, offset + packed])
    entries.set(name, { offset, size, packed, method, crc: u32(p + 16) })
    p += 46 + n + u16(p + 30) + u16(p + 32)
  }
  if (p !== end) throw Error('ZIP DIRECTORY')
  const out: Record<string, Uint8Array<ArrayBuffer>> = Object.create(null)
  for (const [name, e] of entries) {
    const chunk = raw.subarray(e.offset, e.offset + e.packed)
    const data =
      e.method === 0 ? chunk.slice() : inflateSync(chunk, { out: new Uint8Array(e.size + 1) })
    if (data.length !== e.size || crc(data) !== e.crc) throw Error('ZIP CRC · ' + name)
    out[name] = data as Uint8Array<ArrayBuffer>
  }
  return out
}
