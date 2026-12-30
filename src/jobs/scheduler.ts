import { lockResource } from '../projects/ownership'

// Capacity failures need different remedies. Clearing browser storage cannot
// repair RAM exhaustion, and segmenting a job does not free an origin quota.
export function pressureNotice(e: unknown) {
  const cause = String(e)
  if (/QuotaExceeded|STORAGE FULL|NO SPACE|\bENOSPC\b/i.test(cause)) return 'QUEUE STORAGE FULL'
  if (
    /\bMEMORY\b|out of memory|Array buffer allocation failed|Invalid typed array length/i.test(
      cause,
    )
  )
    return 'QUEUE MEMORY'
}

type Item = {
  priority: number
  order: number
  signal?: AbortSignal
  run: () => Promise<void>
  abort: () => void
}
export class JobSchedulerV3 {
  private waiting: Item[] = []
  private running = 0
  private order = 0
  constructor(private max = 1) {}
  schedule<T>(
    priority: number,
    signal: AbortSignal | undefined,
    make: () => Promise<T>,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      signal?.throwIfAborted()
      const item: Item = {
        priority,
        signal,
        order: this.order++,
        abort: () => {
          this.waiting = this.waiting.filter((v) => v !== item)
          reject(signal?.reason ?? new DOMException('Cancelled', 'AbortError'))
        },
        run: async () => {
          signal?.removeEventListener('abort', item.abort)
          try {
            signal?.throwIfAborted()
            resolve(await make())
          } catch (e) {
            reject(e)
          }
        },
      }
      signal?.addEventListener('abort', item.abort, { once: true })
      this.waiting.push(item)
      this.pump()
    })
  }
  private pump() {
    this.waiting.sort((a, b) => b.priority - a.priority || a.order - b.order)
    while (this.running < this.max && this.waiting.length) {
      const item = this.waiting.shift()!
      this.running++
      void item.run().finally(() => {
        this.running--
        this.pump()
      })
    }
  }
}
export async function exclusiveHeavy<T>(work: () => Promise<T>, signal?: AbortSignal) {
  const locks = globalThis.navigator?.locks
  if (locks)
    return locks.request('vela/aurora/heavy', signal ? { signal } : {}, async () => {
      signal?.throwIfAborted()
      return work()
    })
  if (typeof indexedDB === 'undefined') return work()
  const owner = crypto.randomUUID()
  let release
  while (!(release = await lockResource('heavy', owner))) {
    signal?.throwIfAborted()
    await new Promise<void>((r) => setTimeout(r, 250))
  }
  try {
    signal?.throwIfAborted()
    return await work()
  } finally {
    await release()
  }
}
