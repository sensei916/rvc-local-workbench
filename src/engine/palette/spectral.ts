import FFT from 'fft.js'
import { amp, clamp, check, mono, resample, type Track } from '../dsp'
import type { Progress } from '../store'

type Layer = { weight: Float32Array; bias: Float32Array; output: Float32Array }
export type PaletteNet = { id: number; layers: Layer[] }
export const networkRate = 48000
export function readNetwork(raw: ArrayBuffer, index: number): PaletteNet {
  if (raw.byteLength !== 87072) throw Error('AFM LENGTH')
  const v = new DataView(raw)
  const expected = [0x314d4641, 1, 48000, 64, 96, 96, 64, index]
  if (expected.some((n, i) => v.getUint32(4 * i, true) !== n)) throw Error('AFM SHAPE')
  const floats = new Float32Array(21760)
  for (let i = 0; i < floats.length; i++) {
    const f = v.getFloat32(32 + 4 * i, true)
    if (!Number.isFinite(f) || Math.abs(f) > 12) throw Error('AFM COEFFICIENT')
    floats[i] = f
  }
  let cursor = 0
  const take = (n: number) => {
    const data = floats.subarray(cursor, cursor + n)
    cursor += n
    return data
  }
  return {
    id: index,
    layers: [
      [64, 96],
      [96, 96],
      [96, 64],
    ].map(([a, b]) => ({ weight: take(a * b), bias: take(b), output: new Float32Array(b) })),
  }
}
export function inferEnvelope(net: PaletteNet, features: Float32Array) {
  let vector = features
  for (const { weight, bias, output } of net.layers) {
    output.set(bias)
    for (let i = 0, p = 0; i < vector.length; i++) {
      const f = vector[i]
      for (let j = 0; j < output.length; j++, p++) output[j] += weight[p] * f
    }
    for (let j = 0; j < output.length; j++) output[j] = Math.tanh(output[j])
    vector = output
  }
  return vector
}

const tau = 2 * Math.PI
const n = 2048,
  hop = 512,
  bins = n / 2
export const spectralContext = n
const window = Float32Array.from({ length: n }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / n))
const warp = (f: number) =>
  clamp(
    (Math.log1p(f / 700) - Math.log1p(65 / 700)) / (Math.log1p(12200 / 700) - Math.log1p(65 / 700)),
  ) * 63
export type Treatment = {
  pitch: number
  curve?: Float32Array
  offset?: number
  protect: number
  strength: number
  rms: number
}
const wrap = (a: number) => a - tau * Math.round(a / tau)

// Streaming short-time Fourier transform. Analysis and synthesis use
// sine windows with 4x overlap and a constant overlap-add sum of two.
export class SpectralMapper {
  private fft = new FFT(n)
  private frame = new Float32Array(n)
  private spectrum = new Float32Array(2 * n)
  private result = new Float32Array(2 * n)
  private time = new Float32Array(2 * n)
  private power = new Float32Array(bins + 1)
  private phi = new Float64Array(bins + 1)
  private rotation = new Float64Array(bins + 1)
  private rotated = new Float64Array(bins + 1)
  private nearest = new Int32Array(bins + 1)
  private weights = new Float32Array(64)
  private dbs = new Float32Array(64)
  private response = new Float32Array(64)
  private mel: Float32Array
  private tail = new Float32Array(n)
  private head = -n + hop
  private clock = 0
  constructor(
    private rate: number,
    private o: Treatment,
    private net?: PaletteNet,
  ) {
    this.mel = Float32Array.from({ length: bins + 1 }, (_, i) => warp((i * rate) / n))
  }
  private envelope() {
    const { dbs, weights, net, power, mel, response, o } = this
    if (!net) return
    dbs.fill(0)
    weights.fill(0)
    for (let k = 1; k <= bins && (k * this.rate) / n <= 12200; k++) {
      const m = mel[k],
        l = Math.floor(m),
        t = m - l
      dbs[l] += power[k] * (1 - t)
      weights[l] += 1 - t
      if (l < 63) {
        dbs[l + 1] += power[k] * t
        weights[l + 1] += t
      }
    }
    let mean = 0
    for (let i = 0; i < 64; i++) {
      dbs[i] = 10 * Math.log10(1e-12 + dbs[i] / Math.max(1e-6, weights[i]))
      mean += dbs[i] / 64
    }
    for (let i = 0; i < 64; i++) dbs[i] = clamp((dbs[i] - mean) / 18, -3, 3)
    const predicted = inferEnvelope(net, dbs)
    for (let i = 0; i < 64; i++) response[i] += 0.45 * (predicted[i] * 9 * o.strength - response[i])
    let energy = 1e-12,
      after = 1e-12
    for (let k = 1; k < bins; k++) {
      const f = (k * this.rate) / n,
        m = mel[k],
        l = Math.floor(m),
        t = m - l
      const level = response[l] * (1 - t) + response[Math.min(63, l + 1)] * t
      const protect = 1 - clamp((f - 4000) / 5000) * 2 * o.protect
      const gain = amp(level * protect * clamp((16000 - f) / 3800))
      energy += power[k]
      power[k] *= gain * gain
      after += power[k]
      this.spectrum[2 * k] *= gain
      this.spectrum[2 * k + 1] *= gain
    }
    const scale = clamp((energy / after) ** (0.5 * o.rms), 0.5, 2)
    for (let i = 2; i < 2 * bins; i++) this.spectrum[i] *= scale
  }
  // Estimate the instantaneous frequency of spectral peaks; move each
  // peak's neighbourhood as a unit to preserve its internal phase relations.
  private transpose(ratio: number) {
    const { spectrum: x, result: y, nearest, rotation, rotated, phi, power } = this
    y.fill(0)
    let last = -1,
      start = 1
    for (let k = 1; k < bins; k++) {
      const phase = Math.atan2(x[2 * k + 1], x[2 * k])
      const expected = (tau * k * hop) / n
      const advance = expected + wrap(phase - phi[k] - expected)
      phi[k] = phase
      rotated[k] = wrap(rotation[k] + (ratio - 1) * advance)
      if (power[k] < power[k - 1] || power[k] <= power[k + 1]) continue
      if (last >= 0) {
        const middle = (last + k) >> 1
        nearest.fill(last, start, middle + 1)
        start = middle + 1
      }
      last = k
    }
    nearest.fill(last < 0 ? 1 : last, start, bins)
    for (let i = 1; i < bins; i++) {
      const p = nearest[i],
        dest = i + Math.round((ratio - 1) * p)
      const angle = rotated[p]
      rotation[i] = angle
      if (dest < 1 || dest >= bins) continue
      const c = Math.cos(angle),
        s = Math.sin(angle)
      y[2 * dest] += x[2 * i] * c - x[2 * i + 1] * s
      y[2 * dest + 1] += x[2 * i] * s + x[2 * i + 1] * c
    }
    y[0] = x[0]
    return y
  }
  process(input: Float32Array, count = input.length) {
    const out = new Float32Array(count + n)
    out.set(this.tail)
    const { o, fft, frame, spectrum, power } = this
    for (; this.head < this.clock + count; this.head += hop) {
      const start = this.head - this.clock
      for (let i = 0; i < n; i++) frame[i] = (input[start + i] ?? 0) * window[i]
      fft.realTransform(spectrum, frame)
      for (let i = 0; i <= bins; i++) power[i] = spectrum[2 * i] ** 2 + spectrum[2 * i + 1] ** 2
      this.envelope()
      const t = ((this.head + n / 2) * 100) / this.rate - (o.offset ?? 0)
      const at = clamp(t, 0, Math.max(0, (o.curve?.length ?? 0) - 1)),
        i = Math.floor(at)
      const left = o.curve?.[i] ?? 0,
        right = o.curve?.[i + 1] ?? left
      const steps = o.pitch + left + (at - i) * (right - left)
      const shifted =
        o.pitch || o.curve?.length ? this.transpose(2 ** (clamp(steps, -36, 36) / 12)) : spectrum
      fft.completeSpectrum(shifted)
      fft.inverseTransform(this.time, shifted)
      for (let i = Math.max(0, -start); i < n; i++)
        out[start + i] += this.time[i * 2] * window[i] * 0.5
    }
    this.tail.set(out.subarray(count))
    this.clock += count
    return check(out.subarray(0, count))
  }
}
export function convertPalette(t: Track, net: PaletteNet, options: Treatment, on: Progress) {
  const dry = mono(t),
    x = t.rate === networkRate ? dry : resample(dry, t.rate, networkRate)
  const mapper = new SpectralMapper(networkRate, options, net)
  const output = new Float32Array(x.length)
  const page = 65536
  for (let pos = 0; pos < x.length; pos += page) {
    const length = Math.min(page, x.length - pos)
    output.set(mapper.process(x.subarray(pos, pos + length + n), length), pos)
    on('color', (pos + length) / x.length, 'AFM1 · FP32')
  }
  return { vocal: output, reference: [x], rate: networkRate, back: [] }
}
export function testVoice() {
  const rate = networkRate
  const x = Float32Array.from({ length: Math.round(rate * 0.8) }, (_, i) => {
    const t = i / rate,
      p = tau * (167 * t + 11 * t * t)
    let v = 0
    for (let h = 1; h <= 25; h++)
      v +=
        Math.sin(h * p) *
        (0.03 / h + 0.04 * Math.exp(-((h - 4) ** 2) / 3) + 0.016 * Math.exp(-((h - 10) ** 2) / 7))
    return v * Math.sin((t * Math.PI) / 0.8)
  })
  return { rate, channels: [x] }
}
export function trial(net: PaletteNet, on: Progress) {
  const t = testVoice(),
    out = convertPalette(t, net, { pitch: 0, protect: 0.12, strength: 1, rms: 0.9 }, on)
  const delta = out.vocal.reduce((n, x, i) => n + (x - t.channels[0][i]) ** 2, 0)
  const rms = Math.sqrt(out.vocal.reduce((n, x) => n + x * x, 0) / out.vocal.length)
  if (
    !Number.isFinite(delta) ||
    delta < 1e-4 ||
    !Number.isFinite(rms) ||
    rms < 1e-4 ||
    rms > 1 ||
    out.vocal.length !== t.channels[0].length
  )
    throw Error('AFM TRIAL')
  return { rms, delta, frames: out.vocal.length }
}
