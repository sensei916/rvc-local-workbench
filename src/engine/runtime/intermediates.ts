import { cacheGet, cachePut, digest } from '../../projects/store'
import { shaView } from '../../projects/files'
import { sha } from '../assets/download'
// All keys cover an actual signal digest or actual model inputs. No keys built
// from filenames, UI positions, object identity or unverified display names.
export const pipelineVersion = 'aurora-f32/3.0.0/ort-1.23.2/w400-o40-c100'
export function backend(threads: number) {
  return 'wasm-simd-f32/' + threads
}
export async function fingerprint(x: Float32Array | Float64Array) {
  if (x instanceof Float32Array && x.byteLength > 8 * 1024 * 1024) return shaView(x)
  const data =
    x.buffer instanceof ArrayBuffer && x.byteOffset === 0 && x.byteLength === x.buffer.byteLength
      ? x.buffer
      : x.slice().buffer
  return sha(data)
}
type Block = Float32Array | Float32Array[]
type RecordValue<T> = { value: T; digests: string[] }
async function check(data: Block) {
  const values = Array.isArray(data) ? data : [data],
    digests = []
  let size = 0
  for (const x of values) {
    if (!(x instanceof Float32Array) || !x.length) throw Error('CACHE FORMAT')
    size += x.byteLength
    digests.push(await fingerprint(x))
  }
  return { digests, size }
}
// A cache failure must never prevent rendering. Corrupt entries are replaced
// only after computing and validating the new complete stage.
export async function memo<T extends Block>(
  name: string,
  key: unknown,
  make: () => Promise<T>,
  hit?: () => void,
): Promise<T> {
  const address = 'intermediate/' + name + '/' + (await digest([pipelineVersion, key]))
  const old = await cacheGet<RecordValue<T>>(address)
  if (old) {
    try {
      const { digests } = await check(old.value)
      if (old.digests.length === digests.length && digests.every((x, i) => x === old.digests[i])) {
        hit?.()
        return old.value
      }
    } catch {
      /* re-evaluate incomplete data */
    }
  }
  const value = await make()
  try {
    const { digests, size } = await check(value)
    await cachePut(address, { value, digests }, size + 256 + digests.length * 128)
  } catch {
    /* the uncached output remains valid */
  }
  return value
}
