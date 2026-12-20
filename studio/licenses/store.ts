import { download, sha, type AssetOptions } from './assets/download'
import { validateSignature } from './assets/signature'
export { sha }
import { openDB } from 'idb'
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate'
import facts from '../facts.json'
import { codebook } from './pitch'
export type Voice = {
  id: string
  zh: string
  en: string
  group: string
  rate: number
  index: number
  encoder: string
  center: number
  noise: number
  hash: string
  retrieval: string
}
export const voices: Voice[] = facts.map((row) => {
  const [
    id,
    zh,
    en,
    group,
    rate,
    index,
    encoder,
    center,
    noise,
    hash,
    retrieval,
  ] = row as [
    string,
    string,
    string,
    string,
    number,
    number,
    string,
    number,
    number,
    string,
    string,
  ]
  return {
    id,
    zh,
    en,
    group,
    rate,
    index,
    encoder,
    center,
    noise,
    hash,
    retrieval,
  }
})
export const kim = 'Kim_Vocal_2.onnx',
  rm = 'rmvpe.onnx',
  bases = [
    rm,
    'hubert.onnx',
    'hubert-base-japanese.onnx',
    kim,
    'hubert-v1.onnx',
  ]
const pinned: Record<string, string> = {
  [kim]: 'ce74ef3b6a6024ce44211a07be9cf8bc6d87728cc852a68ab34eb8e58cde9c8b',
  'hubert-v1.onnx':
    '8f320084df3fa23ee3ddf1cef48248764ed3ad16fbefb25762c9cfd3d4a685b3',
  'hubert-base-japanese.onnx':
    '57af1e85d0252e74f897a29b6d7433f4d162f193d3edced0fec6e6ed80b6f318',
}
export const modelKey = (v: Voice) => v.id + '.onnx',
  bookKey = (v: Voice) => v.id + '/retrieval.bin'
for (const v of voices) {
  pinned[modelKey(v)] = v.hash
  pinned[bookKey(v)] = v.retrieval
}
const db = () =>
  openDB('vela-studio-preview-models', 1, {
    upgrade(db) {
      for (const name of ['files', 'details', 'custom'])
        db.createObjectStore(name)
    },
  })
type Info = { key: string; size: number; hash: string }
export async function cacheInfo() {
  const d = await db()
  return {
    items: (await d.getAll('details')) as Info[],
    custom: (await d.getAll('custom')) as Voice[],
  }
}
export async function clear() {
  const d = await db()
  const tx = d.transaction(['files', 'details', 'custom'], 'readwrite')
  for (const n of tx.objectStoreNames) await tx.objectStore(n).clear()
  await tx.done
}
async function save(
  key: string,
  blob: Blob,
  expected?: string,
  signal?: AbortSignal,
) {
  const data = await blob.arrayBuffer(),
    hash = await sha(data)
  if (!data.byteLength || [expected, pinned[key]].some((s) => s && hash !== s))
    throw Error('SHA-256 · ' + key)
  if (key.endsWith('.bin')) codebook(data)
  else if (key.endsWith('.onnx')) {
    const v = voices.find((v) => modelKey(v) === key)
    validateSignature(
      data,
      key,
      v ? (v.encoder === 'hubert-v1.onnx' ? 256 : 768) : undefined,
      !!v,
    )
  }
  signal?.throwIfAborted()
  const tx = (await db()).transaction(['files', 'details'], 'readwrite')
  await Promise.all([
    tx.objectStore('files').put(blob, key),
    tx.objectStore('details').put({ key, size: blob.size, hash }, key),
    tx.done,
  ])
}
export async function local(key: string): Promise<ArrayBuffer> {
  const d = await db(),
    blob: Blob = await d.get('files', key)
  if (!blob) throw Error('MISSING · ' + key)
  const a = await blob.arrayBuffer(),
    hash = await sha(a)
  if (
    hash !== (await d.get('details', key))?.hash ||
    (pinned[key] && hash !== pinned[key])
  )
    throw Error('SHA-256 · ' + key)
  return a
}
export type Progress = (
  stage: string,
  fraction: number,
  detail?: string,
  bytesLoaded?: number,
  bytesTotal?: number,
) => void
export async function prepare(
  keys: string[],
  mirror: string | string[],
  progress: Progress,
  opts: AssetOptions = {},
) {
  opts.signal?.throwIfAborted()
  const infos = (await cacheInfo()).items
  for (const key of keys)
    if (opts.pins?.[key] && pinned[key] && opts.pins[key] !== pinned[key])
      throw Error('SHA-256 · ' + key)
  const needed = [...new Set(keys)].filter(
    (k) =>
      !infos.some(
        (v) => v.key === k && (!opts.pins?.[k] || v.hash === opts.pins[k]),
      ),
  )
  if (!needed.length) {
    progress('load', 1)
    return
  }
  const trusted = Object.fromEntries(
    Object.entries(pinned).filter(([, v]) => !!v),
  )
  await download(
    needed,
    typeof mirror === 'string' ? [mirror] : mirror,
    trusted,
    opts,
    (p, k, n, t) => progress('load', p, k, n, t),
    (k, b, h) => save(k, b, h, opts.signal),
  )
}
export async function importModels(
  files: File[],
  target: Voice,
  rate: number,
  encoder: string,
  asNew: boolean,
) {
  if (files.length === 1 && files[0].name.endsWith('.zip')) {
    const pack = unzipSync(new Uint8Array(await files[0].arrayBuffer()), {
      filter: (f) =>
        ['voice.json', 'voice.onnx', 'retrieval.bin'].includes(f.name) &&
        f.originalSize < 650000000,
    })
    const v = JSON.parse(strFromU8(pack['voice.json']))
    if (
      !pack['voice.onnx'] ||
      !pack['retrieval.bin'] ||
      (await sha(pack['voice.onnx'].slice().buffer)) !== v.hash ||
      (await sha(pack['retrieval.bin'].slice().buffer)) !== v.retrieval
    )
      throw Error('ZIP SHA-256')
    return addVoice(
      String(v.en),
      v.rate,
      v.encoder,
      new Blob([pack['voice.onnx'].slice()]),
      new Blob([pack['retrieval.bin'].slice()]),
    )
  }
  const network = files.find(
      (f) => !bases.includes(f.name) && f.name.endsWith('.onnx'),
    ),
    index = files.find((f) => f.name.endsWith('.bin'))
  if (!network && !index && !files.some((f) => bases.includes(f.name)))
    throw Error('ONNX')
  for (const f of files) if (bases.includes(f.name)) await save(f.name, f)
  if (asNew && network) {
    if (!index) throw Error('PPRI')
    return addVoice(network.name.slice(0, -5), rate, encoder, network, index)
  }
  if (network) await save(modelKey(target), network, target.hash)
  if (index) await save(bookKey(target), index, target.retrieval)
}
async function addVoice(
  name: string,
  rate: number,
  encoder: string,
  network: Blob,
  index: Blob,
) {
  if (
    ![32000, 40000, 48000].includes(rate) ||
    !bases.includes(encoder) ||
    !encoder.startsWith('hubert')
  )
    throw Error('MODEL')
  const hash = await sha(await network.arrayBuffer()),
    retrieval = await sha(await index.arrayBuffer())
  const d = codebook(await index.arrayBuffer()).d
  if (d !== (encoder === 'hubert-v1.onnx' ? 256 : 768)) throw Error('PPRI DIM')
  validateSignature(await network.arrayBuffer(), 'voice.onnx', d)
  const id =
    'local-' +
    hash.slice(0, 16) +
    '-' +
    retrieval.slice(0, 8) +
    '-' +
    rate +
    '-' +
    encoder
  const v = {
    id,
    zh: name.slice(0, 60),
    en: name.slice(0, 60),
    group: 'local',
    rate,
    index: 0.35,
    center: 0,
    noise: 0.35,
    hash,
    retrieval,
    encoder,
  }
  const tx = (await db()).transaction(
    ['files', 'details', 'custom'],
    'readwrite',
  )
  for (const [key, blob, digest] of [
    [modelKey(v), network, hash],
    [bookKey(v), index, retrieval],
  ] as const) {
    await tx.objectStore('files').put(blob, key)
    await tx
      .objectStore('details')
      .put({ key, size: blob.size, hash: digest }, key)
  }
  await tx.objectStore('custom').put(v, id)
  await tx.done
  return v
}
export async function packageVoice(v: Voice) {
  const a = await local(modelKey(v)),
    b = await local(bookKey(v))
  return new Blob([
    zipSync(
      {
        'voice.json': strToU8(
          JSON.stringify({ ...v, hash: await sha(a), retrieval: await sha(b) }),
        ),
        'voice.onnx': new Uint8Array(a),
        'retrieval.bin': new Uint8Array(b),
      },
      { level: 0 },
    ).slice(),
  ])
}
