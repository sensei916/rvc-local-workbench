import { sha256 } from '@noble/hashes/sha2.js'
import { sha } from '../engine/assets/download'
import { nativeBinary, storeBinary, restoreBinary } from './binary'
import { studioDB } from './database'
import type { Source } from '../timeline/model'
export const blockFrames = 65536
export type Slot = {
  id: string
  size: number
  storage: 'opfs' | 'indexeddb'
  created: number
  original: boolean
  file?: string
  pageHashes?: string[]
}
export const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
type ByteProgress = (done: number, total: number) => void
export async function shaBlob(blob: Blob, step?: ByteProgress) {
  if (blob.size <= 2 ** 21) {
    const hash = await sha(await blob.arrayBuffer())
    step?.(blob.size, blob.size)
    return hash
  }
  const h = sha256.create()
  for (let pos = 0; pos < blob.size; pos += 2 ** 20) {
    const bytes = new Uint8Array(await blob.slice(pos, pos + 2 ** 20).arrayBuffer())
    h.update(bytes)
    step?.(pos + bytes.byteLength, blob.size)
  }
  return hex(h.digest())
}
export async function shaView(view: Float32Array) {
  if (view.byteLength <= 2 ** 21)
    return sha(
      view.byteOffset === 0 &&
        view.buffer instanceof ArrayBuffer &&
        view.byteLength === view.buffer.byteLength
        ? view.buffer
        : view.slice().buffer,
    )
  const h = sha256.create()
  for (let p = 0; p < view.byteLength; p += 2 ** 20)
    h.update(
      new Uint8Array(view.buffer, view.byteOffset + p, Math.min(2 ** 20, view.byteLength - p)),
    )
  return hex(h.digest())
}
export async function dir() {
  return (await navigator.storage.getDirectory()).getDirectoryHandle('vela-aurora-v3', {
    create: true,
  })
}
export async function slotOf(id: string): Promise<Slot> {
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('ASSET ID')
  const v = await (await studioDB()).get('index', id)
  if (!v || v.id !== id) throw Error('ASSET MISSING · ' + id.slice(0, 8))
  return v
}
export async function exists(s: Source) {
  return !!(await (await studioDB()).getKey('index', s.id))
}
export async function loadBlob(id: string, slot?: Slot): Promise<Blob> {
  const ref = slot ?? (await slotOf(id))
  let b: Blob | undefined
  if (ref.storage === 'opfs') {
    if (!ref.file || !/^pcm-[a-f0-9-]{36}\.part$/.test(ref.file)) throw Error('ASSET NAME')
    b = await (await (await dir()).getFileHandle(ref.file)).getFile()
  } else b = restoreBinary(await (await studioDB()).get('assets', id))
  if (!b || b.size !== ref.size) throw Error('ASSET INCOMPLETE')
  return b
}
export async function verifiedBlob(id: string, step?: ByteProgress) {
  const b = await loadBlob(id)
  if ((await shaBlob(b, step)) !== id) throw Error('ASSET SHA-256')
  return b
}
export async function cleanOrphans(age = 3600000) {
  if (!globalThis.navigator?.storage?.getDirectory) return
  const d = await dir(),
    index: Slot[] = await (await studioDB()).getAll('index')
  const keep = new Set(index.map((v) => v.file))
  for await (const [name, handle] of (
    d as FileSystemDirectoryHandle & { entries(): AsyncIterable<[string, FileSystemHandle]> }
  ).entries()) {
    if (handle.kind !== 'file' || !/^pcm-[a-f0-9-]{36}\.part$/.test(name) || keep.has(name))
      continue
    const file = await (handle as FileSystemFileHandle).getFile()
    if (file.lastModified < Date.now() - age) await d.removeEntry(name).catch(() => {})
  }
}

// Each writer owns a fresh, unreferenced file. Only a complete, length-checked
// object becomes visible through a single index + payload transaction.
type DirectWriter = {
  write(data: Uint8Array<ArrayBuffer>, options: { at: number }): number
  close(): void
  flush(): void
}
async function directWrite(handle: FileSystemFileHandle) {
  const writer = handle as FileSystemFileHandle & {
    createSyncAccessHandle?(): Promise<DirectWriter>
  }
  if (typeof window !== 'undefined' || typeof writer.createSyncAccessHandle !== 'function') return
  try {
    return await writer.createSyncAccessHandle()
  } catch (e) {
    if ((e as Error).name === 'QuotaExceededError') throw e
  }
}
export async function blockSink(size: number, type = 'audio/wav') {
  let direct: DirectWriter | undefined
  let file: string | undefined,
    handle: FileSystemFileHandle | undefined,
    stream: FileSystemWritableFileStream | undefined
  const parts: Blob[] = []
  if (
    typeof globalThis.navigator?.storage?.getDirectory === 'function' &&
    (size >= 4 * 1024 * 1024 || !(await nativeBinary()))
  ) {
    try {
      file = 'pcm-' + crypto.randomUUID() + '.part'
      handle = await (await dir()).getFileHandle(file, { create: true })
      direct = await directWrite(handle)
      if (!direct) stream = await handle.createWritable()
    } catch (e) {
      if (file)
        await dir()
          .then((d) => d.removeEntry(file!))
          .catch(() => {})
      if ((e as Error).name === 'QuotaExceededError') throw e
      file = undefined
      handle = undefined
    }
  }
  let written = 0,
    closed = false
  return {
    async append(data: ArrayBuffer | Blob) {
      if (closed) throw Error('PCM CLOSED')
      written += data instanceof Blob ? data.size : data.byteLength
      if (written > size) throw Error('PCM LENGTH')
      if (direct) {
        const bytes = new Uint8Array(data instanceof Blob ? await data.arrayBuffer() : data)
        let n = 0
        while (n < bytes.length) {
          const delta = direct.write(bytes.subarray(n), { at: written - bytes.length + n })
          if (!Number.isSafeInteger(delta) || delta <= 0 || n + delta > bytes.length)
            throw Error('PCM WRITE')
          n += delta
        }
      } else if (stream) await stream.write(data)
      else parts.push(data instanceof Blob ? data : new Blob([data]))
    },
    async seal() {
      if (closed || written !== size) throw Error('PCM LENGTH')
      if (direct) {
        try {
          direct.flush()
        } finally {
          direct.close()
          direct = undefined
        }
      }
      if (stream) await stream.close()
      closed = true
      const blob = handle ? await handle.getFile() : new Blob(parts, { type })
      if (blob.size !== size) throw Error('PCM WRITE')
      return { file, blob }
    },
    async discard() {
      if (direct) {
        try {
          direct.close()
        } catch {
          /* e.g. already released after disk failure */
        }
        direct = undefined
      }
      if (!closed && stream) await stream.abort().catch(() => {})
      if (file)
        await dir()
          .then((d) => d.removeEntry(file!))
          .catch(() => {})
      parts.length = 0
    },
  }
}
const writes = new Map<string, Promise<void>>()
// Serialize just the publication of a digest, not decoding or writing payloads.
// Existing files must be proven intact before a newly sealed copy is discarded.
export async function commitBlob(
  id: string,
  payload: { file?: string; blob: Blob },
  original: boolean,
  pageHashes?: string[],
) {
  const action = () => publishBlob(id, payload, original, pageHashes)
  const locks = globalThis.navigator?.locks
  if (locks && payload.file) return locks.request('vela/pcm/' + id, action)
  const prev = writes.get(id) ?? Promise.resolve()
  const pending = prev.catch(() => {}).then(action)
  writes.set(id, pending)
  try {
    await pending
  } finally {
    if (writes.get(id) === pending) writes.delete(id)
  }
}
async function publishBlob(
  id: string,
  payload: { file?: string; blob: Blob },
  original: boolean,
  pageHashes?: string[],
) {
  const { file, blob } = payload
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('ASSET ID')
  const d = await studioDB()
  const existing: Slot | undefined = file ? await d.get('index', id) : undefined
  let verified = false
  if (existing?.file && existing.size === blob.size) {
    try {
      verified = (await shaBlob(await loadBlob(id, existing))) === id
    } catch {
      /* A missing or damaged payload is replaced by the newly verified data. */
    }
  }
  const binary = file ? undefined : await storeBinary(blob)
  const tx = d.transaction(['index', 'assets'], 'readwrite')
  const previous: Slot | undefined = await tx.objectStore('index').get(id)
  if (file && verified && previous && previous.file === existing?.file) {
    const current = {
      ...previous,
      original: original || previous.original,
      pageHashes: pageHashes ?? previous.pageHashes,
    }
    await Promise.all([tx.objectStore('index').put(current, id), tx.done])
    if (file !== previous.file)
      await dir()
        .then((folder) => folder.removeEntry(file))
        .catch(() => {})
    return
  }
  const slot: Slot = {
    id,
    size: blob.size,
    storage: file ? 'opfs' : 'indexeddb',
    created: Date.now(),
    original: original || !!previous?.original,
    file,
    pageHashes,
  }
  try {
    if (binary) await tx.objectStore('assets').put(binary, id)
    else if (previous?.storage === 'indexeddb') await tx.objectStore('assets').delete(id)
    await tx.objectStore('index').put(slot, id)
    await tx.done
  } catch (e) {
    await tx.done.catch(() => {})
    throw e
  }
}
export async function writeBlob(blob: Blob, id: string, original: boolean) {
  if (!/^[a-f0-9]{64}$/.test(id) || (await shaBlob(blob)) !== id) throw Error('ASSET SHA-256')
  const d = await studioDB()
  const prev: Slot = await d.get('index', id)
  if (prev && prev.size === blob.size) {
    try {
      await verifiedBlob(id)
      if (original && !prev.original) {
        const tx = d.transaction('index', 'readwrite')
        const active = await tx.store.get(id)
        if (active) await tx.store.put({ ...active, original: true }, id)
        await tx.done
      }
      return
    } catch {
      /* allow a verified replacement for a broken cache record */
    }
  }
  const sink = await blockSink(blob.size)
  try {
    for (let p = 0; p < blob.size; p += 2 ** 20) await sink.append(blob.slice(p, p + 2 ** 20))
    await commitBlob(id, await sink.seal(), original)
  } catch (e) {
    await sink.discard()
    throw e
  }
}
