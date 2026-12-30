import { studioDB } from './database'

// Some private WebKit sessions expose IndexedDB but abort on the first Blob
// write. Probe real transaction completion once per realm, never user content.
type Bytes = { kind: 'vela.binary.v1'; data: ArrayBuffer; type: string; size: number }
export type Binary = Blob | Bytes
let capability: Promise<boolean> | undefined

async function probe() {
  const tx = (await studioDB()).transaction('scratch', 'readwrite')
  const key = 'capability/' + crypto.randomUUID()
  try {
    await Promise.all([tx.store.put(new Blob(['v']), key), tx.store.delete(key), tx.done])
    return true
  } catch (e) {
    await tx.done.catch(() => {})
    if ((e as Error)?.name === 'QuotaExceededError') throw e
    return false
  }
}

export const nativeBinary = () =>
  (capability ??= probe().catch((e) => {
    capability = undefined
    throw e
  }))

// Always perform conversion *before* opening the final write transaction.
// Integrity, logical lengths and revision checks run identically for both formats.
export async function storeBinary(blob: Blob, available?: ArrayBuffer): Promise<Binary> {
  if (await nativeBinary()) return blob
  const data = available ?? (await blob.arrayBuffer())
  if (data.byteLength !== blob.size) throw Error('BINARY LENGTH')
  return { kind: 'vela.binary.v1', data, type: blob.type, size: blob.size }
}
export function isBinary(value: unknown): value is Binary {
  if (value instanceof Blob) return true
  const v = value as Partial<Bytes> | null
  return (
    v?.kind === 'vela.binary.v1' &&
    v.data instanceof ArrayBuffer &&
    v.data.byteLength === v.size &&
    typeof v.type === 'string'
  )
}
export function restoreBinary(value: unknown) {
  if (!isBinary(value)) return undefined
  return value instanceof Blob ? value : new Blob([value.data], { type: value.type })
}
