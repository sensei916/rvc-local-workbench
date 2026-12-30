import { storeBinary, isBinary } from '../projects/binary'
import { checkedZip } from './assets/zip'
import {
  isPrivateBase,
  privateKey,
  attest,
  chooseAccess,
  resetGrants,
  rightsSnapshot,
  setActiveBase,
  inspectState,
  type Binding,
  type Permit,
  type Access,
} from './assets/authorization'
import { download, inspectDownload, sha, type AssetOptions } from './assets/download'
import { validateSignature } from './assets/signature'
import { clearDownloadParts } from './assets/download-cache'
import publisherPins from './assets/publisher-pins.json'
import { isolated } from '../projects/database'
import { zipSync, strFromU8, strToU8 } from 'fflate'
import facts from '../facts.json'
import { codebook } from './pitch'
export { sha }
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
  const [id, zh, en, group, rate, index, encoder, center, noise, hash, retrieval] = row as [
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
  bases = [rm, 'hubert.onnx', 'hubert-base-japanese.onnx', kim, 'hubert-v1.onnx']
// Point-in-time hashes measured from exact publisher-hosted artifacts.
// Published catalog pins below take precedence. This file contains no weights.
export const pinned: Record<string, string> = {
  ...publisherPins.sha256,
  [kim]: 'ce74ef3b6a6024ce44211a07be9cf8bc6d87728cc852a68ab34eb8e58cde9c8b',
  'hubert-v1.onnx': '8f320084df3fa23ee3ddf1cef48248764ed3ad16fbefb25762c9cfd3d4a685b3',
  'hubert-base-japanese.onnx': '57af1e85d0252e74f897a29b6d7433f4d162f193d3edced0fec6e6ed80b6f318',
}
export const modelKey = (v: Voice) => v.id + '.onnx',
  bookKey = (v: Voice) => v.id + '/retrieval.bin'
for (const v of voices) {
  if (v.hash) pinned[modelKey(v)] = v.hash
  if (v.retrieval) pinned[bookKey(v)] = v.retrieval
}
const db = isolated('vela-aurora-models-v3', 'vela-studio-preview-models', (db) => {
  for (const name of ['files', 'details', 'custom']) db.createObjectStore(name)
})
type Info = Binding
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
  await Promise.all([clearDownloadParts(), resetGrants()])
}
async function save(key: string, blob: Blob, expected?: string, signal?: AbortSignal) {
  const data = await blob.arrayBuffer(),
    hash = await sha(data)
  if (!data.byteLength || [expected, pinned[key]].some((s) => s && hash !== s))
    throw Error('SHA-256 · ' + key)
  if (key.endsWith('.bin')) codebook(data)
  else if (key.endsWith('.onnx')) {
    const v = voices.find((v) => modelKey(v) === key)
    validateSignature(data, key, v ? (v.encoder === 'hubert-v1.onnx' ? 256 : 768) : undefined, !!v)
  }
  const value = await storeBinary(blob, data)
  signal?.throwIfAborted()
  const tx = (await db()).transaction(['files', 'details'], 'readwrite')
  await Promise.all([
    tx.objectStore('files').put(value, key),
    tx.objectStore('details').put({ key, size: blob.size, hash }, key),
    tx.done,
  ])
  await attest([{ key, hash, size: blob.size }])
}
export async function local(key: string, access?: Access): Promise<ArrayBuffer> {
  const logical = key
  key = access?.map[logical] ?? logical
  const d = await db(),
    blob = await d.get('files', key)
  if (!isBinary(blob)) throw Error('MISSING · ' + key)
  const a = blob instanceof Blob ? await blob.arrayBuffer() : blob.data,
    hash = await sha(a)
  if (
    hash !== (await d.get('details', key))?.hash ||
    (pinned[key] && hash !== pinned[key]) ||
    (access && access.hashes[logical] !== hash)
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
export function inferenceResources(mode: number, roster: Voice[], analysis = false) {
  return [
    ...new Set([
      rm,
      ...(mode ? [kim] : []),
      ...(analysis ? [] : roster.flatMap((v) => [v.encoder, modelKey(v), bookKey(v)])),
    ]),
  ]
}
async function missing(keys: string[], opts: AssetOptions) {
  opts.signal?.throwIfAborted()
  const d = await db()
  return (
    await Promise.all(
      [...new Set(keys)].map(async (key) => {
        if (opts.pins?.[key] && pinned[key] && opts.pins[key] !== pinned[key])
          throw Error('SHA-256 · ' + key)
        const [detail, blob] = await Promise.all([d.get('details', key), d.get('files', key)])
        const pin = opts.pins?.[key] || pinned[key]
        return detail &&
          isBinary(blob) &&
          blob.size === detail.size &&
          (!pin || detail.hash === pin)
          ? null
          : key
      }),
    )
  ).filter((k): k is string => k !== null)
}
const trustedPins = () => Object.fromEntries(Object.entries(pinned).filter(([, v]) => !!v))
export async function getAccess(
  keys: string[],
  urls: string[],
  permits: Permit[] = [],
  roster: Voice[] = [],
) {
  const [info, state] = await Promise.all([cacheInfo(), rightsSnapshot()])
  const pins = { ...pinned }
  for (const v of roster) {
    pins[modelKey(v)] = v.hash
    if (v.retrieval) pins[bookKey(v)] = v.retrieval
  }
  const plan = chooseAccess(keys, info.items, pins, urls, state, permits)
  const d = await db()
  await Promise.all(
    [...new Set(keys)]
      .filter((k) => !plan.needed.includes(k))
      .map(async (k) => {
        const file = await d.get('files', plan.map[k])
        if (!isBinary(file) || file.size !== plan.sizes?.[k]) throw Error('MISSING · ' + k)
      }),
  )
  return plan
}
export async function mappedVoices(
  list: (Voice & { cached: boolean })[],
  urls: string[],
  permits: Permit[] = [],
) {
  const [info, state] = await Promise.all([cacheInfo(), rightsSnapshot()])
  state.permits.push(...permits)
  return list.map((v) => ({ ...v, status: inspectState(v, info.items, pinned, urls, state) }))
}
export async function approvedPlan(
  keys: string[],
  urls: string[],
  opts: AssetOptions = {},
  permits: Permit[] = [],
  roster: Voice[] = [],
) {
  const access = await getAccess(keys, urls, permits, roster)
  if (!access.needed.length) return null
  const plan = await inspectDownload(
    access.needed,
    access.sources,
    verifiedDownloadPins(access),
    opts,
  )
  return plan
    ? {
        ...plan,
        sources: access.sources,
        licenses: access.licenses,
        cachedBytes: access.cachedBytes,
      }
    : null
}
// Resolve only the selected rights record. Public names can never carry
// different bytes. A separately licensed base is staged in the private namespace.
function verifiedDownloadPins(a: Access) {
  const selected = trustedPins()
  for (const key of a.needed) {
    if (a.map[key] === key) {
      if (!selected[key] || a.hashes[key] !== selected[key]) throw Error('PUBLIC REVISION · ' + key)
    } else {
      if (!isPrivateBase(key) || a.map[key] !== privateKey(key, a.hashes[key]) || !a.sizes?.[key])
        throw Error('PRIVATE PROFILE · ' + key)
      selected[key] = a.hashes[key]
    }
  }
  return selected
}
export async function prepareApproved(a: Access, allowed: string[], progress: Progress) {
  if (!a.needed.length) {
    progress('cached', 1)
    return
  }
  if (a.needed.some((k) => !allowed.includes(k))) throw Error('MODEL DOWNLOAD NOT APPROVED')
  const pins = verifiedDownloadPins(a)
  await download(
    a.needed,
    a.sources,
    pins,
    { allowedKeys: allowed },
    (p, k, n, t) => progress('load', p, k, n, t),
    async (key, blob, hash) => {
      if (a.map[key] === key) {
        await save(key, blob, hash)
        return
      }
      if (
        blob.size !== a.sizes?.[key] ||
        hash !== a.hashes[key] ||
        (await sha(await blob.arrayBuffer())) !== hash
      )
        throw Error('SHA-256 · ' + key)
      await importModels([new File([blob], key)], voices[0], 40000, 'hubert.onnx', false, true)
    },
  )
}
export async function confirmExisting(keys: string[]) {
  const info = await cacheInfo()
  const rows = info.items.filter((i) => keys.includes(i.key))
  if (!rows.length || rows.length !== new Set(keys).size) throw Error('MISSING')
  for (const row of rows) {
    const a = await local(row.key)
    const key = row.logical ?? row.key
    if (key.endsWith('.onnx')) validateSignature(a, key)
    else codebook(a)
  }
  await attest(rows)
}
export async function removeResource(key: string) {
  const d = await db(),
    info = await cacheInfo(),
    state = await rightsSnapshot()
  const row = info.items.find((i) => i.key === key)
  if (!row) throw Error('MISSING')
  const v = info.custom.find((v) => [modelKey(v), bookKey(v)].includes(key))
  const tx = d.transaction(['files', 'details', 'custom'], 'readwrite')
  for (const k of v ? [modelKey(v), bookKey(v)] : [key]) {
    await tx.objectStore('files').delete(k)
    await tx.objectStore('details').delete(k)
  }
  if (v) await tx.objectStore('custom').delete(v.id)
  await tx.done
  if (row.logical && state.active.get(row.logical) === key)
    await setActiveBase(row.logical, undefined)
}
export async function selectProfile(logical: string, key?: string) {
  if (!bases.includes(logical)) throw Error('BASE')
  if (key && !(await cacheInfo()).items.some((i) => i.key === key && i.logical === logical))
    throw Error('PRIVATE PROFILE')
  await setActiveBase(logical, key)
}
export async function inspectPreparation(keys: string[], urls: string[], opts: AssetOptions = {}) {
  const needed = await missing(keys, opts)
  opts.signal?.throwIfAborted()
  if (!needed.length) return null
  return inspectDownload(needed, urls, trustedPins(), opts)
}
export async function prepare(
  keys: string[],
  mirror: string | string[],
  progress: Progress,
  opts: AssetOptions = {},
) {
  const needed = await missing(keys, opts)
  if (opts.allowedKeys && needed.some((k) => !opts.allowedKeys?.includes(k)))
    throw Error('MODEL DOWNLOAD NOT APPROVED')
  if (!needed.length) {
    progress('cached', 1)
    return
  }
  try {
    await download(
      needed,
      typeof mirror === 'string' ? [mirror] : mirror,
      trustedPins(),
      opts,
      (p, k, n, t) => progress('load', p, k, n, t),
      (k, b, h) => save(k, b, h, opts.signal),
    )
  } catch (e) {
    opts.signal?.throwIfAborted()
    if (/HTTP|FETCH|fetch|TIMEOUT|Timeout|SOURCE .*UNAVAILABLE/.test(String(e)))
      throw Error('MODEL FETCH FAILED · ' + String(e))
    throw e
  }
}
// Validate the entire selection before committing anything. The old cache is
// never overwritten by a different revision of a user-selected base network.
export async function importModels(
  files: File[],
  target: Voice,
  rate: number,
  encoder: string,
  asNew: boolean,
  rightsConfirmed = false,
) {
  if (!rightsConfirmed) throw Error('RIGHTS REQUIRED')
  if (
    !files.length ||
    files.length > 7 ||
    files.some((f) => !f.size || f.size > 660000000 || !/\.(onnx|bin|zip)$/i.test(f.name)) ||
    new Set(files.map((f) => f.name)).size !== files.length
  )
    throw Error('MODEL FILES')
  const staged: { blob: Blob; item: Binding }[] = []
  const prepareFile = async (
    key: string,
    blob: Blob,
    expected?: string,
    dim?: number,
    strict = false,
  ) => {
    if (blob.size > (key.endsWith('.bin') ? 4 * 1024 * 1024 : 650000000)) throw Error('MODEL SIZE')
    const bytes = await blob.arrayBuffer(),
      hash = await sha(bytes)
    if (expected && hash !== expected) throw Error('SHA-256 · ' + key)
    if (key.endsWith('.bin')) {
      const b = codebook(bytes)
      if (dim && b.d !== dim) throw Error('PPRI DIM')
    } else validateSignature(bytes, key, dim, strict)
    const personal = bases.includes(key) && hash !== pinned[key]
    const item: Binding = {
      key: personal ? 'private/' + hash + '/' + key : key,
      size: blob.size,
      hash,
      logical: personal ? key : undefined,
      origin: personal || !pinned[key] ? 'private' : 'publisher',
    }
    staged.push({ blob, item })
    return item
  }
  let network: Blob | undefined,
    index: Blob | undefined,
    name = '',
    declaredHash: string | undefined,
    declaredBook: string | undefined
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
    const pack = checkedZip(new Uint8Array(await files[0].arrayBuffer()), {
      files: 3,
      bytes: 655000000,
      allow: (n) =>
        n === 'voice.json'
          ? 65536
          : n === 'voice.onnx'
            ? 650000000
            : n === 'retrieval.bin'
              ? 4194304
              : 0,
    })
    if (!pack['voice.json'] || !pack['voice.onnx'] || !pack['retrieval.bin'])
      throw Error('ZIP CONTENTS')
    const v = JSON.parse(strFromU8(pack['voice.json']))
    if (
      typeof v.en !== 'string' ||
      !v.en.trim() ||
      !/^[a-f0-9]{64}$/.test(v.hash) ||
      !/^[a-f0-9]{64}$/.test(v.retrieval)
    )
      throw Error('ZIP MANIFEST')
    name = v.en
    rate = v.rate
    encoder = v.encoder
    network = new Blob([pack['voice.onnx']])
    index = new Blob([pack['retrieval.bin']])
    declaredHash = v.hash
    declaredBook = v.retrieval
    asNew = true
  } else {
    for (const file of files) {
      if (bases.includes(file.name)) await prepareFile(file.name, file)
      else if (/\.onnx$/i.test(file.name) && !network) {
        network = file
        name = file.name.slice(0, -5)
      } else if (/\.bin$/i.test(file.name) && !index) index = file
      else throw Error('MODEL FILES')
    }
  }
  let v: Voice | undefined
  if (network || index) {
    if (!network || !index) throw Error('ONNX + PPRI')
    if (!asNew) {
      rate = target.rate
      encoder = target.encoder
    }
    if (
      ![32000, 40000, 48000].includes(rate) ||
      !bases.includes(encoder) ||
      !encoder.startsWith('hubert')
    )
      throw Error('MODEL')
    const dim = encoder === 'hubert-v1.onnx' ? 256 : 768
    const net = await prepareFile(
      asNew ? 'voice.onnx' : modelKey(target),
      network,
      asNew ? declaredHash : target.hash,
      dim,
      !asNew && target.group !== 'local',
    )
    const book = await prepareFile(
      asNew ? 'retrieval.bin' : bookKey(target),
      index,
      asNew ? declaredBook : target.retrieval || pinned[bookKey(target)],
      dim,
    )
    if (asNew) {
      const hash = net.hash,
        retrieval = book.hash
      const id =
        'local-' + hash.slice(0, 16) + '-' + retrieval.slice(0, 8) + '-' + rate + '-' + encoder
      v = {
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
      net.key = modelKey(v)
      book.key = bookKey(v)
    }
  }
  const d = await db()
  const values = []
  for (const { blob, item } of staged) values.push({ blob: await storeBinary(blob), item })
  const tx = d.transaction(['files', 'details', 'custom'], 'readwrite')
  for (const { blob, item } of values) {
    await tx.objectStore('files').put(blob, item.key)
    await tx.objectStore('details').put(item, item.key)
  }
  if (v) await tx.objectStore('custom').put(v, v.id)
  await tx.done
  await attest(staged.map((x) => x.item))
  for (const { item } of staged)
    if (bases.includes(item.key)) await setActiveBase(item.key, undefined)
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
