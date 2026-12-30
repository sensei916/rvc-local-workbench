import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { blockSink, slotOf, verifiedBlob } from '../src/projects/files'
import { persistTrack } from '../src/projects/pcm'

const files = new Map<string, Blob>()
let noSpace = false
const folder = {
  async getDirectoryHandle() {
    return folder
  },
  async getFileHandle(name: string, opts?: { create: boolean }) {
    if (!files.has(name) && !opts?.create) throw Error('missing')
    if (!files.has(name)) files.set(name, new Blob())
    return {
      async createWritable() {
        if (noSpace) throw new DOMException('quota', 'QuotaExceededError')
        const parts: BlobPart[] = []
        return {
          async write(x: BlobPart) {
            parts.push(x)
          },
          async close() {
            files.set(name, new Blob(parts))
          },
          async abort() {},
        }
      },
      async getFile() {
        return files.get(name)
      },
    }
  },
  async removeEntry(name: string) {
    files.delete(name)
  },
}
Object.defineProperty(globalThis.navigator, 'storage', {
  configurable: true,
  value: { getDirectory: async () => folder },
})
test('AU-12 · identical OPFS writes reuse a verified file, preserve original status and repair damage', async () => {
  const t = {
    rate: 48000,
    channels: [Float32Array.from({ length: 1048600 }, (_, i) => 0.2 * Math.sin(i / 33))],
  }
  const initial = await persistTrack(t, 'derived', 'vocal')
  const prev = await slotOf(initial.id)
  assert.equal(prev.storage, 'opfs')
  const copies = await Promise.all([
    persistTrack(t, 'audio', 'input'),
    persistTrack(t, 'same', 'vocal'),
  ])
  assert(copies.every((s) => s.id === initial.id))
  assert.equal((await slotOf(initial.id)).original, true)
  assert.equal(files.size, 1)
  assert.equal((await slotOf(initial.id)).file, prev.file)
  const blob = files.get(prev.file!)!
  files.set(prev.file!, new Blob([blob.slice(0, -4), new Uint8Array(4)]))
  await assert.rejects(verifiedBlob(initial.id), /SHA-256/)
  await persistTrack(t, 'repair', 'vocal')
  assert.equal((await verifiedBlob(initial.id)).size, blob.size)
  assert.equal((await slotOf(initial.id)).original, true)
})
test('AU-13 · no untracked partial file on OPFS createWritable quota failure', async () => {
  const n = files.size
  noSpace = true
  try {
    await assert.rejects(blockSink(4 * 1024 * 1024), { name: 'QuotaExceededError' })
    assert.equal(files.size, n)
  } finally {
    noSpace = false
  }
})
