import { Inflate } from 'fflate'
import { crc } from '../engine/assets/zip'

const decoder = new TextDecoder('utf-8', { fatal: true })
export const maxZip = 0xe0000000
export const manifestLimit = 8 * 1024 * 1024
export async function crcBlob(b: Blob) {
  let sum = 0
  for (let pos = 0; pos < b.size; pos += 1048576)
    sum = crc(new Uint8Array(await b.slice(pos, pos + 1048576).arrayBuffer()), sum)
  return sum
}
async function deflated(input: Blob, size: number) {
  const chunks: Blob[] = []
  let total = 0
  const inflater = new Inflate((chunk) => {
    if ((total += chunk.length) > size) throw Error('ZIP SIZE')
    if (chunk.length) chunks.push(new Blob([chunk.slice()]))
  })
  // Bound expansion and reject an inconsistent advertised size before any commit.
  for (let i = 0; i < input.size; i += 8192)
    inflater.push(
      new Uint8Array(await input.slice(i, i + 8192).arrayBuffer()),
      i + 8192 >= input.size,
    )
  if (total !== size) throw Error('ZIP SIZE')
  return new Blob(chunks)
}
// The 22-byte trailer locates a small central directory. Stored entries are
// immutable file slices. Legacy deflate never inflates the archive as a whole.
export async function projectMembers(file: Blob) {
  if (file.size < 22 || file.size > maxZip + 1048576) throw Error('ZIP SIZE')
  const end = file.size - 22,
    footer = new DataView(await file.slice(end).arrayBuffer())
  if (
    footer.getUint32(0, true) !== 0x06054b50 ||
    footer.getUint16(4, true) ||
    footer.getUint16(6, true) ||
    footer.getUint16(20, true)
  )
    throw Error('ZIP FORMAT')
  const start = footer.getUint32(16, true),
    len = footer.getUint32(12, true),
    count = footer.getUint16(10, true)
  if (
    !count ||
    count > 2048 ||
    count !== footer.getUint16(8, true) ||
    len > 1048576 ||
    start + len !== end
  )
    throw Error('ZIP COUNT')
  const c = new DataView(await file.slice(start, end).arrayBuffer())
  const u16 = (p: number) => c.getUint16(p, true),
    u32 = (p: number) => c.getUint32(p, true)
  const entries = new Map<string, Blob>(),
    bounds: [number, number][] = []
  let p = 0,
    total = 0
  for (let i = 0; i < count; i++) {
    if (p + 46 > len || u32(p) !== 0x02014b50) throw Error('ZIP DIRECTORY')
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
      !n ||
      n > 200 ||
      p + 46 + n > len ||
      local + 30 + n > start ||
      ((u32(p + 38) >>> 16) & 0xf000) === 0xa000
    )
      throw Error('ZIP ENTRY')
    const name = decoder.decode(new Uint8Array(c.buffer, p + 46, n))
    if (entries.has(name) || !(name === 'project.json' || /^audio\/[a-f0-9]{64}\.wav$/.test(name)))
      throw Error('ZIP PATH')
    const limit = name === 'project.json' ? manifestLimit : 768000044
    if (
      !size ||
      !packed ||
      size > limit ||
      size > Math.max(1048576, packed * 250) ||
      (total += size) > maxZip ||
      (!method && size !== packed)
    )
      throw Error('ZIP SIZE · ' + name)
    const h = new DataView(await file.slice(local, local + 30 + n).arrayBuffer())
    if (
      h.getUint32(0, true) !== 0x04034b50 ||
      h.getUint16(6, true) !== flags ||
      h.getUint16(8, true) !== method ||
      h.getUint32(14, true) !== u32(p + 16) ||
      h.getUint32(18, true) !== packed ||
      h.getUint32(22, true) !== size ||
      h.getUint16(26, true) !== n ||
      decoder.decode(new Uint8Array(h.buffer, 30, n)) !== name
    )
      throw Error('ZIP HEADER')
    const at = local + 30 + n + h.getUint16(28, true)
    if (at + packed > start || bounds.some(([a, b]) => local < b && at + packed > a))
      throw Error('ZIP BOUNDS')
    bounds.push([local, at + packed])
    const bytes = file.slice(at, at + packed),
      data = method ? await deflated(bytes, size) : bytes
    if (data.size !== size || (await crcBlob(data)) !== u32(p + 16))
      throw Error('ZIP CRC · ' + name)
    entries.set(name, data)
    p += 46 + n + u16(p + 30) + u16(p + 32)
  }
  if (p !== len || !entries.has('project.json')) throw Error('ZIP DIRECTORY')
  return entries
}
