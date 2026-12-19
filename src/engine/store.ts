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
  openDB('vela-models', 1, {
    upgrade(db) {
      for (const name of ['files', 'details', 'custom'])
        db.createObjectStore(name)
    },
  })
type Info = { key: string; size: number; hash: string }
type Resource = {
  chunks: string[]
  sha256: string
  chunkSha256?: string[]
  totalSize?: number
}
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
export async function sha(a: ArrayBuffer) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', a))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
async function save(key: string, blob: Blob, expected?: string) {
  const data = await blob.arrayBuffer(),
    hash = await sha(data)
  if (!data.byteLength || [expected, pinned[key]].some((s) => s && hash !== s))
    throw Error('SHA-256 · ' + key)
  if (key.endsWith('.bin')) codebook(data)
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
) => void
export async function prepare(
  keys: string[],
  mirror: string,
  progress: Progress,
) {
  const infos = (await cacheInfo()).items
  const needed = [...new Set(keys)].filter(
    (k) => !infos.some((v) => v.key === k),
  )
  if (!needed.length) return
  if (!mirror) throw Error('MISSING · ' + needed.join(', '))
  const root = new URL(mirror.replace(/\/?$/, '/'), location.href)
  if (
    (root.protocol !== 'https:' && root.origin !== location.origin) ||
    root.username ||
    root.password ||
    root.search ||
    root.hash
  )
    throw Error('URL')
  async function get(path: string) {
    if (
      !/^models\/[a-z0-9._/-]+\.(json|bin|onnx)$/i.test(path) ||
      path.includes('..') ||
      path.includes('//')
    )
      throw Error('PATH')
    const r = await fetch(new URL(path, root), {
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    })
    if (!r.ok) throw Error('HTTP ' + r.status + ' · ' + path)
    return r
  }
  const manifest = await (await get('models/manifest.json')).json()
  const resources = needed.map((key) => {
    const v = voices.find((v) => bookKey(v) === key),
      m =
        manifest[key] ??
        (key === kim ? manifest['song-separator-kim-vocal-2.onnx'] : undefined)
    const spec: Resource =
      m ??
      (v
        ? {
            chunks: [
              'models/characters/' +
                v.id +
                '/' +
                (v.retrieval
                  ? 'revisions/' +
                    (v.id === 'hoshino'
                      ? '43feadde41b72c90'
                      : v.hash.slice(0, 16)) +
                    '/'
                  : '') +
                'retrieval.bin',
            ],
          }
        : null)
    const expected = pinned[key] || spec?.sha256
    if (!spec?.chunks?.length || !/^([a-f0-9]{64})$/.test(expected))
      throw Error('DIGEST · ' + key)
    return { key, spec, expected }
  })
  const count = resources.reduce((n, x) => n + x.spec.chunks.length, 0)
  let done = 0
  for (const { key, spec, expected } of resources) {
    const pieces: Blob[] = []
    for (const [i, path] of spec.chunks.entries()) {
      progress(
        'load',
        done / count,
        key + ' · ' + (i + 1) + ' / ' + spec.chunks.length,
      )
      const blob = await (await get(path)).blob()
      if (
        spec.chunkSha256 &&
        (await sha(await blob.arrayBuffer())) !== spec.chunkSha256[i]
      )
        throw Error('SHA-256 · ' + path)
      pieces.push(blob)
      done++
    }
    const file = new Blob(pieces)
    if (spec.totalSize && spec.totalSize !== file.size)
      throw Error('SIZE · ' + key)
    await save(key, file, expected)
    progress('load', done / count, key)
  }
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
  codebook(await index.arrayBuffer())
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
  await save(modelKey(v), network, hash)
  await save(bookKey(v), index, retrieval)
  await (await db()).put('custom', v, id)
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
