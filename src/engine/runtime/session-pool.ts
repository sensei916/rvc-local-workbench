// Each inference worker processes jobs in series. Multiple leases may be
// active during a single streaming HuBERT / RVC window. Never evict a lease.
type Handle = { release: () => Promise<void> }
type Entry<T extends Handle> = { value: T; bytes: number; readers: number; discard: boolean }
export class SessionPool<T extends Handle> {
  private entries = new Map<string, Entry<T>>()
  constructor(
    private maxEntries = 2,
    private maxBytes = 384 * 1024 * 1024,
  ) {}
  private async trim(reserve = 0, incoming = 0) {
    let bytes = 0
    for (const item of this.entries.values()) bytes += item.bytes
    for (const [key, item] of this.entries) {
      if (item.readers) continue
      if (
        !item.discard &&
        this.entries.size + incoming <= this.maxEntries &&
        bytes + reserve <= this.maxBytes
      )
        continue
      this.entries.delete(key)
      bytes -= item.bytes
      await item.value.release().catch(() => {})
    }
  }
  async use<R>(
    key: string,
    bytes: number,
    create: () => Promise<T>,
    work: (value: T) => Promise<R>,
  ) {
    let item = this.entries.get(key)
    if (!item) {
      await this.trim(bytes, 1)
      item = { value: await create(), bytes, readers: 0, discard: false }
    } else this.entries.delete(key)
    this.entries.set(key, item)
    item.readers++
    try {
      return await work(item.value)
    } catch (e) {
      item.discard = true
      throw e
    } finally {
      item.readers--
      await this.trim()
    }
  }
  async clear() {
    for (const entry of this.entries.values()) entry.discard = true
    await this.trim()
  }
}
