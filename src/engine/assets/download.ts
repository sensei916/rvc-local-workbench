type Resource = {
  chunks: string[]
  sha256?: string
  chunkSha256?: string[]
  totalSize?: number
}
type Plan = { key: string; spec: Resource; expected: string; paired: boolean }
type Options = {
  signal?: AbortSignal
  timeoutMs?: number
  parallel?: number
  pins?: Record<string, string>
}
export type AssetOptions = Options
export const official = 'https://sensei916.github.io/'
export const rawMirror =
  'https://raw.githubusercontent.com/sensei916/sensei916.github.io/main/'
export const defaultMirrors = [official, rawMirror]
const hex = /^[0-9a-f]{64}$/
function root(s: string) {
  const u = new URL(
    s.replace(/\/?$/, '/'),
    globalThis.document?.baseURI ?? location.href,
  )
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
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', a)),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('')
}
function safe(path: string) {
  if (
    !/^models\/[a-z0-9._/-]+\.(json|bin|onnx|wav|mp3|ogg)$/i.test(path) ||
    path.includes('..') ||
    path.includes('//')
  )
    throw Error('PATH')
}
async function get(base: URL, path: string, opts: Options, limit: number) {
  if (path !== 'assets/rvc-models.json') safe(path)
  const c = new AbortController(),
    stop = () => c.abort(opts.signal?.reason)
  opts.signal?.throwIfAborted()
  opts.signal?.addEventListener('abort', stop, { once: true })
  const timer = setTimeout(
    () => c.abort(new DOMException('TIMEOUT', 'TimeoutError')),
    opts.timeoutMs ?? 45000,
  )
  try {
    const r = await fetch(new URL(path, base), {
      signal: c.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
    if (!r.ok || !r.body) throw Error('HTTP ' + r.status + ' · ' + path)
    const reader = r.body.getReader(),
      parts: Uint8Array<ArrayBuffer>[] = []
    let total = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if ((total += value.byteLength) > limit) throw Error('SIZE · ' + path)
      parts.push(value as Uint8Array<ArrayBuffer>)
    }
    return new Blob(parts)
  } finally {
    clearTimeout(timer)
    opts.signal?.removeEventListener('abort', stop)
    c.abort()
  }
}
async function race<T>(
  sources: URL[],
  opts: Options,
  work: (base: URL, o: Options) => Promise<T>,
) {
  const done = new AbortController()
  const signal = opts.signal
    ? AbortSignal.any([done.signal, opts.signal])
    : done.signal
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
  catalog?: {
    models?: Array<
      Resource & { id: string; retrieval?: string; retrievalSha256?: string }
    >
    baseModels?: Record<string, Resource & { name: string }>
  },
  allowPair = false,
): Plan[] {
  return keys.map((key) => {
    const id = key.split('/')[0].replace(/\.onnx$/, '')
    const v = catalog?.models?.find((x) => x.id === id)
    const base = Object.values(catalog?.baseModels ?? {}).find(
      (x) => x.name === key,
    )
    const m =
      manifest[key] ??
      (key === 'Kim_Vocal_2.onnx'
        ? manifest['song-separator-kim-vocal-2.onnx']
        : undefined)
    const same =
      base && JSON.stringify(base.chunks) === JSON.stringify(m?.chunks)
    const spec: Resource =
      key.endsWith('/retrieval.bin') && v?.retrieval
        ? { chunks: [v.retrieval], sha256: v.retrievalSha256 }
        : v?.chunks
          ? v
          : base?.chunks
            ? same
              ? { ...m, ...base }
              : base
            : m
    const expected = pins[key] || spec?.sha256 || ''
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
      (!Number.isSafeInteger(spec.totalSize) ||
        spec.totalSize < 1 ||
        spec.totalSize > 650000000)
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
export async function download(
  keys: string[],
  urls: string[],
  pins: Record<string, string>,
  opts: Options,
  notify: (
    fraction: number,
    key: string,
    loaded: number,
    total: number,
  ) => void,
  save: (key: string, b: Blob, hash: string) => Promise<void>,
) {
  const roots = [...new Set(urls.filter(Boolean).map((x) => root(x).href))].map(
    (x) => new URL(x),
  )
  if (!roots.length) throw Error('MISSING · ' + keys.join(', '))
  const trustedPair =
    roots.length === 2 &&
    defaultMirrors.every((u) => roots.some((r) => r.href === u))
  const { plans, first } = await race(roots, opts, async (b, o) => {
    const json = async (path: string) =>
      JSON.parse(
        await (
          await get(
            b,
            path,
            { ...o, timeoutMs: opts.timeoutMs ?? 12000 },
            4000000,
          )
        ).text(),
      )
    const manifest = await json('models/manifest.json')
    const catalog = defaultMirrors.includes(b.href)
      ? await json('assets/rvc-models.json')
      : undefined
    return {
      plans: resolveResources(
        keys,
        manifest,
        { ...opts.pins, ...pins },
        catalog,
        trustedPair,
      ),
      first: b,
    }
  })
  const mirrors = [first, ...roots.filter((b) => b !== first)]
  const count = plans.reduce((s, p) => s + p.spec.chunks.length, 0)
  const total = plans.every((p) => p.spec.totalSize)
    ? plans.reduce((s, p) => s + p.spec.totalSize!, 0)
    : 0
  let done = 0,
    loaded = 0
  for (const { key, spec, expected, paired } of plans) {
    const mark = done,
      bytes = loaded
    for (let round = 0; ; round++) {
      const abort = new AbortController()
      const signal = opts.signal
        ? AbortSignal.any([opts.signal, abort.signal])
        : abort.signal
      const pieces: Blob[] = []
      let index = 0,
        size = 0
      const next = async () => {
        while (index < spec.chunks.length) {
          signal.throwIfAborted()
          const i = index++,
            path = spec.chunks[i]
          let last: unknown
          for (
            let attempt = 0;
            attempt < Math.max(2, mirrors.length);
            attempt++
          ) {
            signal.throwIfAborted()
            try {
              const b = await get(
                mirrors[(round + attempt) % mirrors.length],
                path,
                { ...opts, signal },
                Math.min(spec.totalSize ?? 650000000, 650000000),
              )
              if (paired) {
                // Both independently fetched copies must match before the part enters the assembly.
                const other = await get(
                  mirrors[(round + attempt + 1) % 2],
                  path,
                  { ...opts, signal },
                  b.size,
                )
                if (
                  b.size !== other.size ||
                  (await sha(await b.arrayBuffer())) !==
                    (await sha(await other.arrayBuffer()))
                )
                  throw Error('MIRROR SHA-256 · ' + path)
              }
              if (
                !b.size ||
                (spec.chunkSha256 &&
                  (await sha(await b.arrayBuffer())) !== spec.chunkSha256[i])
              )
                throw Error('SHA-256 · ' + path)
              signal.throwIfAborted()
              if ((size += b.size) > (spec.totalSize ?? 650000000))
                throw Error('SIZE · ' + key)
              pieces[i] = b
              loaded += b.size
              done++
              notify(Math.min(0.999, done / count), key, loaded, total)
              break
            } catch (e) {
              last = e
            }
          }
          if (!pieces[i]) throw last
        }
      }
      try {
        notify(done / count, key, loaded, total)
        await Promise.all(
          Array.from(
            {
              length: Math.min(
                spec.chunks.length,
                Math.max(1, Math.min(4, opts.parallel ?? 3)),
              ),
            },
            next,
          ),
        )
        signal.throwIfAborted()
        if (spec.totalSize && spec.totalSize !== size)
          throw Error('SIZE · ' + key)
        await save(key, new Blob(pieces), expected)
        notify(done / count, key, loaded, total)
        break
      } catch (e) {
        abort.abort()
        opts.signal?.throwIfAborted()
        if (
          paired ||
          round + 1 >= mirrors.length ||
          !/(SHA-256|SIZE)/.test(String(e))
        )
          throw e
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
    const manifest = JSON.parse(
      await (await get(b, 'models/manifest.json', o, 4000000)).text(),
    )
    const hash = manifest.previews?.[id]?.sha256
    if (!hex.test(hash)) throw Error('NO_PREVIEW')
    const data = await get(b, path, o, 2000000)
    if ((await sha(await data.arrayBuffer())) !== hash) throw Error('SHA-256')
    return data.slice(0, data.size, 'audio/wav')
  })
}
