import kernel from './peak-kernel.json'
const frames = 65536
type Meter = (channels: Float32Array[], peaks: Float32Array) => void
let cached: Meter | null | undefined
function init(taps: Float64Array[]): Meter | null {
  try {
    // Single small fixed working set per worker. Plain SIMD only (no relaxed
    // math), no imports, no growth or per-song allocation in this module.
    const code = Uint8Array.from(atob(kernel.bytes), (x) => x.charCodeAt(0))
    const instance = new WebAssembly.Instance(new WebAssembly.Module(code))
    const { memory, accumulate } = instance.exports as {
      memory: WebAssembly.Memory
      accumulate: (n: number) => void
    }
    const coefficients = new Float64Array(memory.buffer, 0, 96)
    for (let i = 0; i < 32; i++) for (let p = 0; p < 3; p++) coefficients[3 * i + p] = taps[p][i]
    const signal = new Float32Array(memory.buffer, 1024, frames + 32)
    const result = new Float32Array(memory.buffer, 264192, frames + 2)
    return (channels, peaks) => {
      for (let pos = 0; pos < peaks.length; pos += frames) {
        const n = Math.min(frames, peaks.length - pos)
        const first = pos - 15
        const from = Math.max(first, 0)
        const last = Math.min(pos + n + 16, peaks.length)
        result.fill(0, 0, n + 1)
        for (const x of channels) {
          if (first < 0) signal.fill(0, 0, -first)
          signal.set(x.subarray(from, last), from - first)
          signal.fill(0, last - first, n + 32)
          accumulate(n)
        }
        peaks.set(result.subarray(0, n), pos)
      }
    }
  } catch {
    return null
  }
}
export function peakMeter(taps: Float64Array[]) {
  if (cached === undefined) cached = init(taps)
  return cached
}
