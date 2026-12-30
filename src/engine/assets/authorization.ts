import { isolated } from '../../projects/database'
import registry from './models.json'
import grants from './authorized.json'

// Per-resource rights attestations are bound to immutable bytes, never a display name.
// Private import and distribution rights intentionally have different types.
export type Permit = {
  key: string
  sha256: string
  source: string
  license: string
  bytes?: number
  profile?: 'private-base'
}
export type Binding = {
  key: string
  hash: string
  size: number
  logical?: string
  origin?: 'private' | 'publisher'
}
export type Access = {
  sizes?: Record<string, number>
  map: Record<string, string>
  hashes: Record<string, string>
  needed: string[]
  sources: string[]
  licenses: string[]
  cachedBytes: number
}
export const catalog = new Map(registry.entries.map((v) => [v.id, v]))
export const isPrivateBase = (key: string) =>
  [
    'hubert.onnx',
    'hubert-v1.onnx',
    'hubert-base-japanese.onnx',
    'rmvpe.onnx',
    'Kim_Vocal_2.onnx',
  ].includes(key)
export const privateKey = (key: string, hash: string) => 'private/' + hash + '/' + key
const db = isolated(
  'vela-aurora-rights-v3',
  'vela-resonance-rights',
  (d) => {
    d.createObjectStore('local')
    d.createObjectStore('remotes')
    d.createObjectStore('active')
    d.createObjectStore('runs')
  },
  ['local', 'active', 'remotes'],
)
const proof = (key: string, hash: string) => key + '@' + hash
export function validatePermit(p: Permit): Permit {
  if (
    !p ||
    typeof p.key !== 'string' ||
    !/^([a-zA-Z0-9_-]+\.onnx|[a-zA-Z0-9_-]+\/retrieval\.bin)$/.test(p.key) ||
    !/^[0-9a-f]{64}$/.test(p.sha256) ||
    typeof p.license !== 'string' ||
    !p.license.trim() ||
    p.license.length > 600 ||
    typeof p.source !== 'string' ||
    (p.bytes !== undefined &&
      (!Number.isSafeInteger(p.bytes) || p.bytes < 1 || p.bytes > 650000000))
  )
    throw Error('LICENSE MANIFEST')
  if (
    p.profile !== undefined &&
    (p.profile !== 'private-base' || !isPrivateBase(p.key) || !p.bytes)
  )
    throw Error('PRIVATE PROFILE')
  const u = new URL(p.source, globalThis.location?.href)
  if (
    (u.protocol !== 'https:' && u.origin !== location.origin) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !u.pathname.endsWith('/')
  )
    throw Error('LICENSE SOURCE')
  return {
    key: p.key,
    sha256: p.sha256,
    source: u.href,
    license: p.license.trim(),
    bytes: p.bytes,
    profile: p.profile,
  }
}
export async function registerPermits(entries: Permit[]) {
  if (!entries.length || entries.length > 200) throw Error('LICENSE MANIFEST')
  const checked = entries.map(validatePermit)
  const d = await db(),
    tx = d.transaction('remotes', 'readwrite')
  // A publisher may provide more than one independently licensed mirror of
  // exactly the same artifact. Preserve them without broadening any grant.
  for (const p of checked) {
    const k = proof(p.key, p.sha256)
    const legacy = (await tx.store.get(k)) as Permit | undefined
    if (legacy?.source === p.source) await tx.store.delete(k)
    await tx.store.put(p, [k, p.source])
  }
  await tx.done
}
export async function allPermits() {
  const d = await db()
  return [...(grants as Permit[]), ...((await d.getAll('remotes')) as Permit[])].map(validatePermit)
}
export async function attest(items: Binding[]) {
  const d = await db(),
    tx = d.transaction(['active', 'local'], 'readwrite')
  for (const item of items) {
    await tx
      .objectStore('local')
      .put({ time: Date.now(), scope: 'private' }, proof(item.key, item.hash))
    if (item.logical) await tx.objectStore('active').put(item.key, item.logical)
  }
  await tx.done
}
export async function resetGrants() {
  const d = await db()
  await Promise.all(['local', 'active', 'remotes', 'runs'].map((s) => d.clear(s)))
}
export async function setActiveBase(logical: string, key: string | undefined) {
  const d = await db()
  if (key) await d.put('active', key, logical)
  else await d.delete('active', logical)
}
export async function recordRun(signature: string, backend: string) {
  await (await db()).put('runs', { time: Date.now(), backend }, signature)
}
export async function rightsSnapshot() {
  const d = await db()
  const [yes, keys, values, runs, permits] = await Promise.all([
    d.getAllKeys('local'),
    d.getAllKeys('active'),
    d.getAll('active'),
    d.getAllKeys('runs'),
    allPermits(),
  ])
  return {
    yes: new Set(yes.map(String)),
    active: new Map(keys.map((k, i) => [String(k), String(values[i])])),
    runs: new Set(runs.map(String)),
    permits,
  }
}
export type RightsSnapshot = Awaited<ReturnType<typeof rightsSnapshot>>
export function chooseAccess(
  keys: string[],
  items: Binding[],
  pinned: Record<string, string>,
  urls: string[],
  state: RightsSnapshot,
  extra: Permit[] = [],
): Access {
  const a: Access = {
    sizes: {},
    map: {},
    hashes: {},
    needed: [],
    sources: [],
    licenses: [],
    cachedBytes: 0,
  }
  const permits = [...state.permits, ...extra.map(validatePermit)]
  for (const key of new Set(keys)) {
    const mapped = state.active.get(key) ?? key
    const item = items.find((i) => i.key === mapped)
    if (item) {
      if (!state.yes.has(proof(item.key, item.hash))) throw Error('RIGHTS REQUIRED · ' + key)
      if (mapped === key && pinned[key] && item.hash !== pinned[key])
        throw Error('SHA-256 · ' + key)
      if (mapped !== key && item.logical !== key) throw Error('PRIVATE PROFILE · ' + key)
      a.sizes![key] = item.size
      a.map[key] = mapped
      a.hashes[key] = item.hash
      a.cachedBytes += item.size
      continue
    }
    if (mapped !== key) throw Error('PRIVATE PROFILE MISSING · ' + key)
    // A personal base receipt can only fill an absent logical base. Existing
    // installations and all publisher voice / PPRI digests are immutable.
    const profiles = permits.filter(
      (p) => p.profile === 'private-base' && p.key === key && p.sha256 !== pinned[key],
    )
    if (new Set(profiles.map((p) => p.sha256 + '@' + p.bytes)).size > 1)
      throw Error('AMBIGUOUS PRIVATE PROFILE · ' + key)
    const personal = profiles[0]
    const expected = personal?.sha256 ?? pinned[key]
    const known = personal
      ? profiles
      : permits.filter((p) => p.key === key && p.sha256 === expected)
    if (!known.length) throw Error('LICENSE PENDING · ' + key)
    if (!urls.length) throw Error('LOCAL MODELS MISSING · ' + key)
    const approved = urls.filter((url) => known.some((p) => p.source === url))
    const common = a.needed.length ? a.sources.filter((s) => approved.includes(s)) : approved
    if (!common.length) throw Error('UNAPPROVED SOURCE · ' + key)
    a.sources = common
    a.needed.push(key)
    a.hashes[key] = expected
    a.map[key] = personal ? privateKey(key, expected) : key
    if (personal) a.sizes![key] = personal.bytes!
    a.licenses.push(...known.filter((p) => common.includes(p.source)).map((p) => p.license))
  }
  a.licenses = [...new Set(a.licenses)]
  return a
}
export function signature(a: Access) {
  return JSON.stringify(Object.entries(a.hashes).sort(([x], [y]) => x.localeCompare(y)))
}
export function inspectState(
  v: { id: string; hash: string; rate: number; encoder: string; retrieval: string },
  items: Binding[],
  pinned: Record<string, string>,
  urls: string[],
  state: RightsSnapshot,
) {
  const entry = catalog.get(v.id)
  const keys = ['rmvpe.onnx', v.encoder, v.id + '.onnx', v.id + '/retrieval.bin']
  const history = entry?.history.some((h) => h.sha256 === v.hash && h.rate === v.rate) ?? false
  const missing = entry?.availability.historical === 'missing-parts'
  let ready = false,
    installed = false,
    verified = false,
    reason = '',
    downloadable = false
  let revision = ''
  try {
    const a = chooseAccess(
      keys,
      items,
      { ...pinned, [keys[2]]: v.hash, [keys[3]]: v.retrieval || pinned[keys[3]] },
      urls,
      state,
    )
    installed = !a.needed.length
    downloadable = !installed
    revision = signature(a)
    verified = installed && state.runs.has(revision)
    ready = installed || downloadable
  } catch (e) {
    reason = String(e).replace(/^Error: /, '')
  }
  return {
    history,
    missing,
    ready,
    installed,
    verified,
    downloadable,
    reason,
    revision,
    rights: ready ? ('personal' as const) : ('pending' as const),
    reviewed: false,
  }
}

export async function revokePermits() {
  await (await db()).clear('remotes')
}
