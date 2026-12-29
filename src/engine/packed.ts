import parts from './parts.json'
import { sha } from './store'
export async function unpack(root: string, key: keyof typeof parts) {
  const spec = parts[key]
  const chunks: Blob[] = new Array(spec.chunks.length)
  let next = 0
  async function load() {
    while (next < chunks.length) {
      const i = next++
      const response = await fetch(new URL(spec.chunks[i], root), {
        credentials: 'omit',
        redirect: 'error',
      })
      if (!response.ok) throw Error('Runtime HTTP ' + response.status)
      chunks[i] = await response.blob()
    }
  }
  await Promise.all([load(), load(), load(), load()])
  // Bound decompression to the audited runtime length. Avoid a second
  // complete allocation for Response.arrayBuffer() on constrained devices.
  const reader = new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  chunks.length = 0
  const dest = new Uint8Array(spec.length)
  let offset = 0
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      if (value.length > dest.length - offset) {
        await reader.cancel().catch(() => {})
        throw Error('Runtime length')
      }
      dest.set(value, offset)
      offset += value.length
    }
  } finally {
    reader.releaseLock()
  }
  if (offset !== spec.length || (await sha(dest.buffer)) !== spec.sha256)
    throw Error('Runtime SHA-256')
  return dest.buffer
}
