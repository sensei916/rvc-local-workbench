import publisherPins from './publisher-pins.json'
import {
  existingDownloadPartKeys,
  forgetDownloadParts,
  getDownloadCooldown,
  keepDownloadParts,
  readDownloadPart,
  saveDownloadCooldown,
} from './download-cache'

type Resource = {
  chunks: string[]
  sha256?: string
  chunkSha256?: string[]
  totalSize?: number
}
type Plan = { key: string; spec: Resource; expected: string; paired: boolean }
type Catalog = {
  models?: Array<Resource & { id: string; retrieval?: string; retrievalSha256?: string }>
  baseModels?: Record<string, Resource & { name: string }>
}
export type DownloadDetails = {
  keys: string[]
  bytes: number
  completeSize: boolean
  paired: boolean
}
type Options = {
  signal?: AbortSignal
  timeoutMs?: number
  parallel?: number
  pins?: Record<string, string>
  allowedKeys?: string[]
}
export type AssetOptions = Options
export const official = 'https://sensei916.github.io/'
export const rawMirror = 'https://raw.githubusercontent.com/sensei916/sensei916.github.io/main/'
// Publisher's documented public static distribution, not its protected service.
export const publicStatic = 'https://postprep-ae6.pages.dev/'
export const defaultMirrors = [publicStatic, official, rawMirror]
const hex = /^[0-9a-f]{64}$/
function root(s: string) {
  const u = new URL(s.replace(/\/?$/, '/'), globalThis.document?.baseURI ?? location.href)
  if (
    (u.protocol !== 'https:' && u.origin !== location.origin) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash
  )
    throw Error('URL')
  return u
}
export async function sha(a: ArrayBuffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', a)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
function safe(path: string) {
  if (
    !/^models\/[a-z0-9._/-]+\.(json|bin|onnx|wav|mp3|ogg|afm)$/i.test(path) ||
    path.includes('..') ||
    path.includes('//')
  )
    throw Error('PATH')
}
class RateLimitError extends Error {
  constructor(
    readonly until: number,
    resource?: string,
  ) {
    const seconds = Math.max(1, Math.ceil((until - Date.now()) / 1000))
    super('HTTP 429 · Retry-After ' + seconds + 's' + (resource ? ' · ' + resource : ''))
  }
}
function retryUntil(value: string | null) {
  const now = Date.now()
  if (value && /^\d{1,10}$/.test(value.trim())) return now + Math.max(1, Number(value)) * 1000
  const date = value && Date.parse(value)
  return date && date > now ? date : now + 30000
}
function parallelLimit(override?: number) {
  const device = globalThis.navigator as
    | (Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string }
        userAgentData?: { mobile?: boolean }
        deviceMemory?: number
      })
    | undefined
  const connection = device?.connection
  const limited = connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType ?? '')
  const portable =
    device?.userAgentData?.mobile ||
    (device?.maxTouchPoints ?? 0) > 1 ||
    (device?.deviceMemory !== undefined && device.deviceMemory < 4) ||
    (device?.hardwareConcurrency ?? 8) < 4
  // Bound simultaneous bodies and digest copies; the browser/CDN still controls
  // connections and throughput. Metred/slow devices do not ramp concurrency.
  const max = limited ? 2 : portable ? 4 : 6
  return Math.min(max, Number.isFinite(override) ? Math.max(1, Math.floor(override!)) : max)
}
async function get(
  base: URL,
  path: string,
  opts: Options,
  limit: number,
  onRateLimit?: (until: number) => void,
) {
  if (path !== 'assets/rvc-models.json') safe(path)
  const c = new AbortController(),
    stop = () => c.abort(opts.signal?.reason)
  opts.signal?.throwIfAborted()
  opts.signal?.addEventListener('abort', stop, { once: true })
  let timer: ReturnType<typeof setTimeout>
  const arm = () => {
    clearTimeout(timer)
    timer = setTimeout(
      () => c.abort(new DOMException('TIMEOUT', 'TimeoutError')),
      opts.timeoutMs ?? 45000,
    )
  }
  arm()
  try {
    const r = await fetch(new URL(path, base), {
      signal: c.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
    if (r.status === 429) {
      const until = retryUntil(r.headers.get('Retry-After'))
      onRateLimit?.(until)
      await saveDownloadCooldown(base.origin, until)
      throw new RateLimitError(until)
    }
    if (!r.ok || !r.body) throw Error('HTTP ' + r.status + ' · ' + path)
    const length = Number(r.headers.get('content-length'))
    if (length > limit) throw Error('SIZE · ' + path)
    let reader = r.body.getReader()
    const ranges =
      r.headers.get('accept-ranges') === 'bytes' && !!length && !r.headers.get('content-encoding')
    const etag = r.headers.get('etag')
    let resumed = false
    const parts: Uint8Array<ArrayBuffer>[] = []
    let total = 0
    while (true) {
      let item: ReadableStreamReadResult<Uint8Array>
      try {
        item = await reader.read()
        if (item.done && length && total !== length && !r.headers.get('content-encoding'))
          throw Error('INCOMPLETE · ' + path)
      } catch (e) {
        if (
          !onRateLimit ||
          !ranges ||
          !etag ||
          etag.startsWith('W/') ||
          resumed ||
          !total ||
          total >= length ||
          c.signal.aborted
        )
          throw e
        resumed = true
        const rest = await fetch(new URL(path, base), {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          redirect: 'error',
          signal: c.signal,
          headers: { Range: 'bytes=' + total + '-', 'If-Range': etag },
        })
        if (rest.status === 429) {
          const until = retryUntil(rest.headers.get('Retry-After'))
          onRateLimit(until)
          await saveDownloadCooldown(base.origin, until)
          throw new RateLimitError(until)
        }
        if (
          rest.status !== 206 ||
          !rest.body ||
          rest.headers.get('content-range') !==
            'bytes ' + total + '-' + (length - 1) + '/' + length ||
          rest.headers.get('etag') !== etag
        )
          throw Error('RANGE RESPONSE')
        reader = rest.body.getReader()
        continue
      }
      if (item.done) break
      const value = item.value
      // Timeout stalled connections, not active large downloads on mobile.
      arm()
      if ((total += value.byteLength) > limit) throw Error('SIZE · ' + path)
      parts.push(value as Uint8Array<ArrayBuffer>)
    }
    return new Blob(parts)
  } catch (e) {
    opts.signal?.throwIfAborted()
    if (e instanceof RateLimitError) throw new RateLimitError(e.until, path)
    if (c.signal.reason?.name === 'TimeoutError')
      throw new DOMException('TIMEOUT · ' + path, 'TimeoutError')
    if (e instanceof TypeError) throw Error('FETCH · ' + path)
    throw e
  } finally {
    clearTimeout(timer!)
    opts.signal?.removeEventListener('abort', stop)
    c.abort()
  }
}
async function race<T>(sources: URL[], opts: Options, work: (base: URL, o: Options) => Promise<T>) {
  const done = new AbortController()
  const signal = opts.signal ? AbortSignal.any([done.signal, opts.signal]) : done.signal
  try {
    return await Promise.any(sources.map((b) => work(b, { ...opts, signal })))
  } catch (e) {
    opts.signal?.throwIfAborted()
    throw e instanceof AggregateError ? e.errors[0] : e
  } finally {
    done.abort()
  }
}
export function resolveResources(
  keys: string[],
  manifest: Record<string, Resource>,
  pins: Record<string, string>,
  catalog?: Catalog,
  allowPair = false,
): Plan[] {
  return keys.map((key) => {
    const id = key.split('/')[0].replace(/\.onnx$/, '')
    const v = catalog?.models?.find((x) => x.id === id)
    const base = Object.values(catalog?.baseModels ?? {}).find((x) => x.name === key)
    const m =
      manifest[key] ??
      (key === 'Kim_Vocal_2.onnx' ? manifest['song-separator-kim-vocal-2.onnx'] : undefined)
    const same = base && JSON.stringify(base.chunks) === JSON.stringify(m?.chunks)
    const candidate: Resource =
      key.endsWith('/retrieval.bin') && v?.retrieval
        ? { chunks: [v.retrieval], sha256: v.retrievalSha256 }
        : v?.chunks
          ? v
          : base?.chunks
            ? same
              ? { ...m, ...base }
              : base
            : m
    const expected = pins[key] || candidate?.sha256 || ''
    const measured =
      (publisherPins.sha256 as Record<string, string>)[key] === expected
        ? (publisherPins.bytes as Record<string, number>)[key]
        : undefined
    const spec =
      candidate && measured && !candidate.totalSize
        ? { ...candidate, totalSize: measured }
        : candidate
    // Limited to two publisher endpoints for legacy files missing a whole-file digest.
    const paired =
      allowPair &&
      !expected &&
      (key === 'hubert.onnx' ||
        key === 'rmvpe.onnx' ||
        (!!v && key === v.id + '/retrieval.bin' && !!v.retrieval))
    if (
      !spec?.chunks?.length ||
      !Array.isArray(spec.chunks) ||
      spec.chunks.length > 512 ||
      new Set(spec.chunks).size !== spec.chunks.length ||
      (!paired && !hex.test(expected))
    )
      throw Error(
        'DIGEST · ' +
          key +
          ' · 缺少可信摘要，请导入文件或使用完整镜像 / Import locally or use a verified mirror',
      )
    if (spec.sha256 && expected !== spec.sha256) throw Error('SHA-256 · ' + key)
    if (
      spec.totalSize !== undefined &&
      (!Number.isSafeInteger(spec.totalSize) || spec.totalSize < 1 || spec.totalSize > 650000000)
    )
      throw Error('SIZE · ' + key)
    if (
      spec.chunkSha256 &&
      (spec.chunkSha256.length !== spec.chunks.length ||
        !spec.chunkSha256.every((s) => hex.test(s)))
    )
      throw Error('CHUNK DIGEST')
    spec.chunks.forEach(safe)
    return { key, spec, expected, paired }
  })
}
function approvedRoots(urls: string[]) {
  return [...new Set(urls.filter(Boolean).map((x) => root(x).href))].map((x) => new URL(x))
}
async function firstOf<T>(roots: URL[], opts: Options, work: (base: URL) => Promise<T>) {
  let last: unknown
  for (const b of roots) {
    opts.signal?.throwIfAborted()
    try {
      return await work(b)
    } catch (e) {
      if (e instanceof RateLimitError) throw e
      last = e
    }
  }
  opts.signal?.throwIfAborted()
  throw last ?? Error('SOURCE UNAVAILABLE')
}
async function downloadPlan(
  keys: string[],
  urls: string[],
  pins: Record<string, string>,
  opts: Options,
) {
  keys = [...new Set(keys)]
  if (opts.allowedKeys && keys.some((k) => !opts.allowedKeys!.includes(k)))
    throw Error('MODEL DOWNLOAD NOT APPROVED')
  const roots = approvedRoots(urls)
  if (!roots.length) throw Error('LOCAL MODELS MISSING')
  opts.signal?.throwIfAborted()
  for (const base of roots) {
    const until = await getDownloadCooldown(base.origin)
    if (until > Date.now()) throw new RateLimitError(until)
  }
  const optional = (e: unknown) => {
    if (e instanceof RateLimitError) throw e
    opts.signal?.throwIfAborted()
    return undefined
  }
  const publisherSources = roots.every((r) => defaultMirrors.includes(r.href))
  const trustedPair =
    publisherSources && [official, rawMirror].every((u) => roots.some((r) => r.href === u))
  const json = async <T>(b: URL, path: string) =>
    JSON.parse(
      await (await get(b, path, { ...opts, timeoutMs: opts.timeoutMs ?? 8000 }, 4000000)).text(),
    ) as T
  if (publisherSources) {
    // The official Pages origin publishes the catalog; the publisher's Raw endpoint
    // may be the only one serving the manifest. This does not set chunk priority.
    const [catalog, manifest] = await Promise.all([
      firstOf(roots, opts, (b) => json<Catalog>(b, 'assets/rvc-models.json')).catch(optional),
      firstOf(roots, opts, (b) => json<Record<string, Resource>>(b, 'models/manifest.json')).catch(
        optional,
      ),
    ])
    opts.signal?.throwIfAborted()
    if (!catalog && !manifest) throw Error('SOURCE METADATA UNAVAILABLE')
    return {
      plans: resolveResources(
        keys,
        manifest ?? {},
        { ...opts.pins, ...pins },
        catalog,
        trustedPair,
      ),
      roots,
    }
  }
  // Never merge metadata across independent custom hosts.
  const plans = await firstOf(roots, opts, async (b) =>
    resolveResources(keys, await json<Record<string, Resource>>(b, 'models/manifest.json'), {
      ...opts.pins,
      ...pins,
    }),
  )
  return { plans, roots }
}
async function probePart(base: URL, path: string, spec: Resource, opts: Options) {
  safe(path)
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 4000)
  try {
    const r = await fetch(new URL(path, base), {
      method: 'HEAD',
      signal: opts.signal ? AbortSignal.any([opts.signal, signal]) : signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
    if (r.status === 429) {
      const until = retryUntil(r.headers.get('Retry-After'))
      await saveDownloadCooldown(base.origin, until)
      throw new RateLimitError(until)
    }
    if (r.status === 404 || r.status === 410)
      return { available: false, reason: 'HTTP ' + r.status }
    // A SPA fallback or blocked HEAD is not a model hit. Do not use GET
    // or Range here; only the user can authorize transfer of a model body.
    const type = r.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
    const binary =
      !!type &&
      /^(application\/(?:octet-stream|(?:x-)?onnx|(?:x-)?binary)|binary\/octet-stream)$/.test(type)
    const length = r.headers.get('content-length')
    const bytes = length === null ? undefined : Number(length)
    const badSize =
      bytes !== undefined &&
      (!Number.isSafeInteger(bytes) ||
        bytes <= 0 ||
        (!!spec.totalSize &&
          (bytes > spec.totalSize || (spec.chunks.length === 1 && bytes !== spec.totalSize))))
    const exactSingleSize =
      bytes !== undefined && spec.chunks.length === 1 && bytes === spec.totalSize
    if (r.status !== 200 || badSize || (type ? !binary : !exactSingleSize))
      return { available: null, reason: r.status === 200 ? 'TYPE OR LENGTH' : 'HTTP ' + r.status }
    return { available: true, bytes, reason: '' }
  } catch (e) {
    if (e instanceof RateLimitError) throw e
    opts.signal?.throwIfAborted()
    return { available: null, reason: signal.aborted ? 'TIMEOUT' : 'NETWORK / CORS' }
  }
}
export async function inspectDownload(
  keys: string[],
  urls: string[],
  pins: Record<string, string>,
  opts: Options,
): Promise<DownloadDetails> {
  keys = [...new Set(keys)]
  const { plans, roots } = await downloadPlan(keys, urls, pins, opts)
  const checks = await Promise.all(
    plans.map(async ({ spec, paired, key }) => {
      const endpoints = paired
        ? roots.filter((r) => r.href === official || r.href === rawMirror)
        : roots
      // No model bytes before consent. Probe one representative part per required
      // resource; verify all parts against the resolved plan after consent.
      const first = await probePart(endpoints[0], spec.chunks[0], spec, opts)
      const observed =
        first.available === true && !paired
          ? [first]
          : [
              first,
              ...(await Promise.all(
                endpoints.slice(1).map((b) => probePart(b, spec.chunks[0], spec, opts)),
              )),
            ]
      const required = paired ? 2 : 1
      const confirmed = observed.filter((x) => x.available === true)
      if (confirmed.length < required) {
        const possible = observed.filter((x) => x.available !== false).length
        return {
          key,
          state: possible < required ? 'missing' : 'unknown',
          reason: [...new Set(observed.map((o) => o.reason))].join(', '),
          size: 0,
        }
      }
      const size =
        spec.totalSize ??
        (spec.chunks.length === 1 ? confirmed.find((x) => x.bytes)?.bytes : undefined)
      return { key, state: 'ready', size: size ? size * required : 0 }
    }),
  )
  const missing = checks.find((x) => x.state === 'missing')
  if (missing) throw Error('MODEL SOURCE NOT PUBLISHED · ' + missing.key + ' · ' + missing.reason)
  const unknown = checks.find((x) => x.state === 'unknown')
  if (unknown)
    throw Error('MODEL SOURCE AVAILABILITY UNKNOWN · ' + unknown.key + ' · ' + unknown.reason)
  const sizes = checks.map((x) => x.size)
  return {
    keys,
    bytes: sizes.reduce((sum, n) => sum + n, 0),
    completeSize: sizes.every((n) => n !== 0),
    paired: plans.some((x) => x.paired),
  }
}
export async function download(
  keys: string[],
  urls: string[],
  pins: Record<string, string>,
  opts: Options,
  notify: (fraction: number, key: string, loaded: number, total: number) => void,
  save: (key: string, b: Blob, hash: string) => Promise<void>,
) {
  const { plans, roots: mirrors } = await downloadPlan(keys, urls, pins, opts)
  const count = plans.reduce((s, p) => s + p.spec.chunks.length, 0)
  const total = plans.every((p) => p.spec.totalSize)
    ? plans.reduce((s, p) => s + p.spec.totalSize!, 0)
    : 0
  const maxWorkers = parallelLimit(opts.parallel)
  let done = 0,
    loaded = 0
  const throttle = new Map<string, number>()
  const initial = await Promise.all(
    [...new Set(mirrors.map((m) => m.origin))].map(
      async (origin) => [origin, await getDownloadCooldown(origin)] as const,
    ),
  )
  for (const [origin, until] of initial) throttle.set(origin, until)
  const acquire = async (base: URL, path: string, o: Options, limit: number) => {
    const until = throttle.get(base.origin) ?? 0
    if (until > Date.now()) throw new RateLimitError(until)
    return get(base, path, o, limit, (until) => {
      throttle.set(base.origin, Math.max(throttle.get(base.origin) ?? 0, until))
    })
  }
  for (const { key, spec, expected, paired } of plans) {
    // Keep whole-asset verification serial to bound peak assembly/validation memory.
    // Before that, allow more direct chunks in flight on capable connections.
    const endpoints = paired
      ? mirrors.filter((r) => r.href === official || r.href === rawMirror)
      : mirrors
    const partKeys =
      !paired && spec.chunks.length > 1 && hex.test(expected)
        ? (spec.chunkSha256?.map((h, i) => expected + '/' + i + '/' + h) ?? [])
        : []
    const resumeKeys = partKeys.length ? await existingDownloadPartKeys() : new Set<string>()
    const mark = done,
      bytes = loaded
    for (let round = 0; ; round++) {
      const abort = new AbortController()
      const signal = opts.signal ? AbortSignal.any([opts.signal, abort.signal]) : abort.signal
      const pieces: Blob[] = []
      const commits = new Set<Promise<void>>()
      let pending: { key: string; data: Blob }[] = []
      let scheduled: Promise<void> | undefined
      // A worker can be terminated immediately after a progress event. Wait
      // for its staging transaction first. Coalesce adjacent completions so
      // even a single connection can make progress without waiting for peers.
      function checkpoint(part: { key: string; data: Blob }) {
        pending.push(part)
        if (!scheduled) {
          const batch = new Promise<void>((resolve) => setTimeout(resolve, 12)).then(async () => {
            const items = pending
            pending = []
            scheduled = undefined
            await keepDownloadParts(items)
          })
          scheduled = batch
          commits.add(batch)
          void batch.then(
            () => commits.delete(batch),
            () => commits.delete(batch),
          )
        }
        return scheduled
      }
      let index = 0,
        size = 0,
        assembling = false
      const next = async () => {
        while (index < spec.chunks.length) {
          signal.throwIfAborted()
          const i = index++,
            path = spec.chunks[i],
            digest = spec.chunkSha256?.[i],
            partKey = partKeys[i]
          let part = resumeKeys.has(partKey) ? await readDownloadPart(partKey) : undefined
          if (part && (await sha(await part.arrayBuffer())) !== digest) {
            await forgetDownloadParts([partKey])
            part = undefined
          }
          if (!part) {
            let last: unknown
            for (let attempt = 0; attempt < Math.max(2, endpoints.length); attempt++) {
              signal.throwIfAborted()
              try {
                const base = endpoints[(round + attempt) % endpoints.length]
                const b = await acquire(
                  base,
                  path,
                  { ...opts, signal },
                  Math.min(spec.totalSize ?? 650000000, 650000000),
                )
                if (paired) {
                  // Legacy unpinned files still require both approved copies.
                  const other = await acquire(
                    endpoints.find((m) => m !== base)!,
                    path,
                    { ...opts, signal },
                    b.size,
                  )
                  if (
                    b.size !== other.size ||
                    (await sha(await b.arrayBuffer())) !== (await sha(await other.arrayBuffer()))
                  )
                    throw Error('MIRROR SHA-256 · ' + path)
                }
                if (!b.size || (digest && (await sha(await b.arrayBuffer())) !== digest))
                  throw Error('SHA-256 · ' + path)
                signal.throwIfAborted()
                if (partKey) await checkpoint({ key: partKey, data: b })
                part = b
                break
              } catch (e) {
                if (e instanceof RateLimitError) throw e // Do not evade 429 via another mirror.
                last = e
                if (
                  /HTTP 5|TIMEOUT|fetch|INCOMPLETE/i.test(String(e)) &&
                  attempt + 1 < Math.max(2, endpoints.length)
                )
                  await new Promise<void>((resolve, reject) => {
                    const abort = () => {
                      clearTimeout(timer)
                      reject(signal.reason)
                    }
                    const timer = setTimeout(
                      () => {
                        signal.removeEventListener('abort', abort)
                        resolve()
                      },
                      Math.min(4000, 250 * 2 ** attempt),
                    )
                    signal.addEventListener('abort', abort, { once: true })
                  })
              }
            }
            if (!part) throw last
          }
          signal.throwIfAborted()
          if (size + part.size > (spec.totalSize ?? 650000000)) throw Error('SIZE · ' + key)
          size += part.size
          pieces[i] = part
          loaded += part.size
          done++
          notify(Math.min(0.999, total ? loaded / total : done / count), key, loaded, total)
        }
      }
      try {
        notify(total ? loaded / total : done / count, key, loaded, total)
        await Promise.all(
          Array.from(
            { length: Math.min(spec.chunks.length, paired ? Math.min(2, maxWorkers) : maxWorkers) },
            next,
          ),
        )
        signal.throwIfAborted()
        assembling = true
        if (spec.totalSize && spec.totalSize !== size) throw Error('SIZE · ' + key)
        // Complete model storage still independently checks the whole-file digest
        // and model signature. Staged parts are not visible to the engine.
        await save(key, new Blob(pieces), expected)
        await Promise.all(commits)
        await forgetDownloadParts(partKeys)
        notify(total ? loaded / total : done / count, key, loaded, total)
        break
      } catch (e) {
        abort.abort()
        await Promise.all(commits)
        opts.signal?.throwIfAborted()
        if (!/(SHA-256|SIZE)/.test(String(e))) throw e
        if (partKeys.length) {
          if (assembling) await forgetDownloadParts(partKeys)
          throw e
        }
        if (paired || round + 1 >= endpoints.length) throw e
        done = mark
        loaded = bytes
      } finally {
        abort.abort()
        pieces.length = 0
      }
    }
  }
}
export async function sample(urls: string[], id: string, signal?: AbortSignal) {
  if (!/^[a-z0-9_-]+$/i.test(id)) throw Error('ID')
  if (!urls.length) throw Error('NO_PREVIEW')
  return race(urls.map(root), { signal }, async (b, o) => {
    const path = 'models/previews/' + id + '.wav'
    const manifest = JSON.parse(await (await get(b, 'models/manifest.json', o, 4000000)).text())
    const hash = manifest.previews?.[id]?.sha256
    if (!hex.test(hash)) throw Error('NO_PREVIEW')
    const data = await get(b, path, o, 2000000)
    if ((await sha(await data.arrayBuffer())) !== hash) throw Error('SHA-256')
    return data.slice(0, data.size, 'audio/wav')
  })
}
