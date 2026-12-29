import { crc, checkedZip } from '../engine/assets/zip'
import { sha } from '../engine/assets/download'
import { readNative } from '../engine/mix/wave'
import {
  loadBlob,
  verifiedBlob,
  writeBlob,
  sourcesOf,
  validateSession,
  save,
  digest,
} from './store'
import { restored, type Session, type Source } from '../timeline/model'
const byteCap = 640 * 1024 * 1024
const encoder = new TextEncoder()
// Uncompressed ZIP32 assembled from immutable Blob parts. At most one member is read to compute its CRC.
export async function pack(entries: { name: string; blob: Blob }[], limit = 0xe0000000) {
  if (
    !entries.length ||
    entries.length > 2048 ||
    entries.reduce((n, e) => n + e.blob.size, 0) > limit
  )
    throw Error('ZIP SIZE')
  const locals: BlobPart[] = [],
    central: Uint8Array<ArrayBuffer>[] = []
  let offset = 0,
    center = 0
  const seen = new Set<string>()
  for (const { name, blob } of entries) {
    if (seen.has(name) || !/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.[A-Za-z0-9]+$/.test(name))
      throw Error('ZIP PATH')
    seen.add(name)
    const file = encoder.encode(name),
      sum = crc(new Uint8Array(await blob.arrayBuffer()))
    const head = new Uint8Array(30 + file.length),
      v = new DataView(head.buffer)
    v.setUint32(0, 0x04034b50, true)
    v.setUint16(4, 20, true)
    v.setUint16(12, 0x21, true)
    v.setUint32(14, sum, true)
    v.setUint32(18, blob.size, true)
    v.setUint32(22, blob.size, true)
    v.setUint16(26, file.length, true)
    head.set(file, 30)
    const item = new Uint8Array(46 + file.length),
      c = new DataView(item.buffer)
    c.setUint32(0, 0x02014b50, true)
    c.setUint16(4, 20, true)
    item.set(head.subarray(4, 30), 6)
    c.setUint32(42, offset, true)
    item.set(file, 46)
    locals.push(head, blob)
    central.push(item)
    offset += head.length + blob.size
    center += item.length
  }
  const end = new ArrayBuffer(22),
    footer = new DataView(end)
  footer.setUint32(0, 0x06054b50, true)
  footer.setUint16(8, entries.length, true)
  footer.setUint16(10, entries.length, true)
  footer.setUint32(12, center, true)
  footer.setUint32(16, offset, true)
  return new Blob([...locals, ...central, end], { type: 'application/zip' })
}
export async function exportProject(s: Session) {
  validateSession(s)
  const assets = sourcesOf(s)
  const manifest = JSON.stringify({ format: 'vela-project/2', digest: await digest(s), session: s })
  const parts = [{ name: 'project.json', blob: new Blob([manifest]) }]
  if (parts[0].blob.size > 4 * 1024 * 1024) throw Error('PROJECT MANIFEST SIZE')
  for (const x of assets) {
    const blob = await loadBlob(x.id)
    if ((await sha(await blob.arrayBuffer())) !== x.id) throw Error('PROJECT ASSET SHA-256')
    parts.push({ name: 'audio/' + x.id + '.wav', blob })
  }
  return pack(parts, byteCap)
}
export async function importProject(file: Blob) {
  if (file.size > byteCap + 1024 * 1024) throw Error('PROJECT ZIP SIZE')
  const data = checkedZip(new Uint8Array(await file.arrayBuffer()), {
    bytes: byteCap,
    files: 2048,
    allow: (n) =>
      n === 'project.json' ? 4 * 1024 * 1024 : /^audio\/[a-f0-9]{64}\.wav$/.test(n) ? byteCap : 0,
  })
  const doc = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data['project.json']))
  if (doc.format !== 'vela-project/2' || doc.digest !== (await digest(doc.session)))
    throw Error('PROJECT DIGEST')
  const session = validateSession(doc.session)
  const sources = sourcesOf(session)
  if (sources.length + 1 !== Object.keys(data).length) throw Error('PROJECT ASSET COUNT')
  for (const x of sources) {
    const bytes = data['audio/' + x.id + '.wav']
    if (!bytes || (await sha(bytes.slice().buffer)) !== x.id) throw Error('PROJECT ASSET SHA-256')
    const t = readNative(bytes.slice().buffer)
    if (t.rate !== x.rate || t.channels.length !== x.channels || t.channels[0].length !== x.length)
      throw Error('PROJECT ASSET METADATA')
  }
  // Do not overwrite another project or trust embedded model/cache state.
  for (const s of sources)
    await writeBlob(
      new Blob([data['audio/' + s.id + '.wav']]),
      s.id,
      session.project.sources.some((x) => x.id === s.id),
    )
  session.project = restored(session.project)
  await save(session, '导入备份')
  return session
}
export async function stemPack(stems: Source[], master: Source, native: Source[] = []) {
  const parts = [{ name: 'master.wav', blob: await verifiedBlob(master.id) }]
  const names: {
    file: string
    label: string
    sampleRate: number
    frames: number
    sha256: string
  }[] = []
  for (const [kind, list] of [
    ['tracks', stems],
    ['native', native],
  ] as const) {
    for (let i = 0; i < list.length; i++) {
      const s = list[i],
        name = kind + '/' + String(i + 1).padStart(3, '0') + '.wav'
      const blob = await loadBlob(s.id)
      if ((await sha(await blob.arrayBuffer())) !== s.id) throw Error('STEM SHA-256')
      parts.push({ name, blob })
      names.push({ file: name, label: s.name, sampleRate: s.rate, frames: s.length, sha256: s.id })
    }
  }
  parts.push({ name: 'tracks.json', blob: new Blob([JSON.stringify(names, null, 2)]) })
  return pack(parts)
}
