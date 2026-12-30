import { test } from 'node:test'
import assert from 'node:assert/strict'
import { peaks, limit, master, resample, type PCM } from '../src/engine/dsp'
import { neighbors } from '../src/engine/pitch'
const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x))
const kernels = [0.25, 0.5, 0.75].map((f) => {
  const x = Float64Array.from({ length: 32 }, (_, k) => sinc(k - 15 - f) * sinc((k - 15 - f) / 16))
  const sum = x.reduce((a, b) => a + b, 0)
  return x.map((v) => v / sum)
})
function scalar(xs: PCM[]) {
  const out = new Float32Array(xs[0].length)
  for (const x of xs)
    for (let i = 0; i < out.length; i++) {
      let top = Math.abs(x[i])
      for (const h of kernels) {
        let sum = 0
        for (let k = 0; k < 32; k++) sum += h[k] * (x[i + k - 15] ?? 0)
        top = Math.max(top, Math.abs(sum))
      }
      out[i] = Math.max(out[i], top)
    }
  return out
}
const signal = (n: number, phase = 0) =>
  Float32Array.from(
    { length: n },
    (_, i) => 0.87 * Math.sin(i * 0.55 + phase) + 0.5 * Math.cos(i * 2.75 - phase),
  )
test('A06 · the 4× FIR agrees with scalar f64 for both channels across odd page boundaries', () => {
  for (const n of [1, 2, 5, 14, 15, 16, 17, 31, 32, 33, 1537, 65535, 65536, 65537, 131073]) {
    const xs = [signal(n), signal(n, 2)]
    assert.deepEqual(peaks(xs), scalar(xs))
  }
  for (const x of [Float32Array.of(NaN), Float32Array.of(Infinity), new Float32Array(0)])
    assert.throws(() => peaks([x]), /PCM/)
  assert.throws(() => peaks([signal(2), signal(3)]), /LENGTH/)
})
test('A06 · gain matching and the limiter retain the ceiling on recomputed scalar peaks', () => {
  const input = [signal(34567), signal(34567, 1.1)]
  for (const y of [limit(input, 48000), master(input, 48000, input)]) {
    assert(scalar(y).every((s) => s <= 10 ** (-1 / 20)))
    assert.notEqual(y[0], input[0])
  }
  assert.deepEqual(input, [signal(34567), signal(34567, 1.1)])
})
test('A06 · resampling the middle of the signal keeps its absolute phase after LRU eviction', () => {
  const x = signal(4399)
  for (const [from, to] of [
    [44100, 48000],
    [48000, 16000],
    [32000, 44100],
    [96000, 8000],
    [40000, 44100],
    [48000, 44100],
    [44100, 48000],
  ]) {
    const complete = resample(x, from, to)
    const zero = Math.round(complete.length * 0.4)
    assert.deepEqual(
      resample(x.subarray(750), from, to, 101, zero, 750),
      complete.slice(zero, zero + 101),
    )
  }
})
test('A07 · nearest eight PPRI centres are stable when ties straddle the cut', () => {
  const d = 256,
    n = 12,
    centers = new Float32Array(d * n)
  for (let i = 0; i < n; i++) centers[i * d + i] = 1
  const q = new Float32Array(d),
    best = neighbors(q, { n, d, centers })
  assert.deepEqual(best, q.slice().fill(1 / 8, 0, 8))
  q[11] = 1
  assert.deepEqual(neighbors(q, { n, d, centers }), q)
})
