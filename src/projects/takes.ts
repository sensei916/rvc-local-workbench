import { studioDB } from './database'
import { blockFrames, shaView } from './files'
import { ChunkedPCMStore } from './pcm'

export type Recording = {
  key: string
  rate: number
  start: number
  updated: number
  frames: number
  pages: number
  open: boolean
}
const valid = (key: string) => {
  if (!/^[a-f0-9-]{36}$/.test(key)) throw Error('TAKE KEY')
  return key
}
const info = (id: string) => 'take-info/' + valid(id)
const prefix = (id: string) => 'take-pcm/' + valid(id) + '/'
const range = (prefix: string) => IDBKeyRange.bound(prefix, prefix + '\uffff')
const guard = (key: string) => 'vela-v3.take.' + valid(key)
const active = new Set<string>()
const locks = () => globalThis.navigator?.locks
async function free(d: Recording) {
  if (active.has(d.key)) return false
  if (!d.open) return true
  if (locks()?.query) {
    try {
      return !(await locks().query()).held?.some((x) => x.name === guard(d.key))
    } catch {
      /* fall through to expiring heartbeat */
    }
  }
  return d.updated < Date.now() - 35_000
}
export async function interruptedTakes() {
  const docs: Recording[] = await (await studioDB()).getAll('scratch', range('take-info/'))
  const idle = await Promise.all(docs.map(free))
  return docs.filter((d, i) => d.frames > 0 && idle[i]).sort((a, b) => b.start - a.start)
}
async function checked(key: string) {
  const item: Recording | undefined = await (await studioDB()).get('scratch', info(key))
  if (!item || item.key !== key || !(await free(item))) throw Error('TAKE OWNED')
  if (
    !Number.isInteger(item.pages) ||
    item.pages < 1 ||
    item.pages > 200000 ||
    !Number.isSafeInteger(item.frames) ||
    item.frames > 192000000 ||
    item.frames < 1 ||
    !Number.isSafeInteger(item.rate) ||
    item.rate < 8000 ||
    item.rate > 192000 ||
    item.frames > item.rate * 14400
  )
    throw Error('TAKE LENGTH')
  return item
}
async function erase(key: string) {
  const tx = (await studioDB()).transaction('scratch', 'readwrite')
  await Promise.all([tx.store.delete(info(key)), tx.store.delete(range(prefix(key))), tx.done])
}
export async function discardTake(key: string) {
  await checked(key)
  await erase(key)
}
export async function recoverTake(key: string, name: string, signal?: AbortSignal) {
  const doc = await checked(key)
  const db = await studioDB()
  async function* samples() {
    let out = new Float32Array(blockFrames),
      n = 0
    for (let i = 0; i < doc.pages; i++) {
      signal?.throwIfAborted()
      const page = await db.get('scratch', prefix(key) + i)
      const data = page?.data
      if (
        !(data instanceof Float32Array) ||
        !data.length ||
        data.length > blockFrames ||
        (await shaView(data)) !== page.hash
      )
        throw Error('TAKE CHECKSUM')
      for (let a = 0; a < data.length;) {
        const length = Math.min(out.length - n, data.length - a)
        out.set(data.subarray(a, a + length), n)
        n += length
        a += length
        if (n === blockFrames) {
          yield [out]
          out = new Float32Array(blockFrames)
          n = 0
        }
      }
    }
    if (n) yield [out.subarray(0, n)]
  }
  signal?.throwIfAborted()
  return ChunkedPCMStore.write(
    { length: doc.frames, channels: 1, rate: doc.rate },
    name,
    'recording',
    samples(),
  )
}

// The metadata and each packet are committed in the same transaction. The
// microphone holds only a small FIFO in JS. A stopped take stays recoverable
// until both its immutable source and the destination project are durable.
export class TakeWriter {
  private readonly record: Recording
  private deferred = Promise.resolve()
  private error?: unknown
  private count = 0
  private scheduled = 0
  private samples = new Float32Array(16384)
  private n = 0
  private live = true
  private release?: () => void
  private pulse?: ReturnType<typeof setInterval>
  private constructor(
    rate: number,
    private readonly fail: (err: unknown) => void,
  ) {
    this.record = {
      key: crypto.randomUUID(),
      rate,
      start: Date.now(),
      updated: Date.now(),
      frames: 0,
      pages: 0,
      open: true,
    }
  }
  static async open(rate: number, onFailure: (e: unknown) => void) {
    const writer = new TakeWriter(rate, onFailure)
    const { key } = writer.record
    if (!Number.isSafeInteger(rate) || rate < 8000 || rate > 192000) throw Error('AUDIO RATE')
    await studioDB()
    if (locks()) {
      await new Promise<void>((resolve, reject) => {
        void locks()
          .request(
            guard(key),
            () =>
              new Promise<void>((done) => {
                writer.release = done
                resolve()
              }),
          )
          .catch(reject)
      })
    } else {
      writer.pulse = setInterval(() => {
        if (writer.live && writer.count && !writer.scheduled) writer.push()
      }, 10000)
    }
    active.add(key)
    return writer
  }
  get length() {
    return this.count
  }
  append(x: Float32Array) {
    if (!this.live || this.error) return
    if (this.count + x.length > Math.min(192000000, 14400 * this.record.rate)) {
      this.stopByError(Error('AUDIO LIMIT'))
      return
    }
    for (let a = 0; a < x.length;) {
      const count = Math.min(x.length - a, this.samples.length - this.n)
      this.samples.set(x.subarray(a, a + count), this.n)
      a += count
      this.n += count
      this.count += count
      if (this.n === this.samples.length || this.count === 4096) this.flush()
      if (this.error) return
    }
  }
  flush() {
    if (!this.n || !this.live || this.error) return
    if (this.scheduled >= 12) {
      this.stopByError(Error('TAKE SLOW'))
      return
    }
    const data = this.samples.slice(0, this.n)
    this.n = 0
    this.push(data)
  }
  private stopByError(e: unknown) {
    if (this.error) return
    this.error = e
    this.fail(e)
  }
  private push(data?: Float32Array, closed = false) {
    this.scheduled++
    this.deferred = this.deferred
      .then(async () => {
        if (this.error && !closed) return
        const d = this.record
        if (!d.frames && !data) return
        const page = data ? { data, hash: await shaView(data) } : null
        const tx = (await studioDB()).transaction('scratch', 'readwrite')
        const next = {
          ...d,
          updated: Date.now(),
          open: !closed,
          pages: d.pages + Number(!!data),
          frames: d.frames + (data?.length ?? 0),
        }
        await Promise.all([
          page ? tx.store.put(page, prefix(d.key) + d.pages) : undefined,
          tx.store.put(next, info(d.key)),
          tx.done,
        ])
        Object.assign(d, next)
      })
      .catch((e) => this.stopByError(e))
      .finally(() => {
        this.scheduled--
      })
  }
  async finish(discard = false) {
    if (!this.live) throw Error('CLOSED')
    if (!discard) this.flush()
    this.live = false
    if (!discard) this.push(undefined, true)
    clearInterval(this.pulse)
    try {
      await this.deferred
      if (discard) {
        await erase(this.record.key)
        return
      }
      if (this.error) throw this.error
      if (!this.count || this.record.frames !== this.count) throw Error('TAKE EMPTY')
      return { ...this.record }
    } finally {
      active.delete(this.record.key)
      this.release?.()
    }
  }
}
