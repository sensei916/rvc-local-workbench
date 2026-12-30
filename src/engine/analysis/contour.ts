import { mono, clamp, resample, type Track } from '../dsp'
import { inspect } from './doctor'
import { ChunkedPCMStore } from '../../projects/pcm'
import { IntegratedLoudness } from '../mix/meters'
import { cacheGet, cachePut } from '../../projects/store'
import type { Source } from '../../timeline/model'
export type Peaks = { min: Float32Array; max: Float32Array; span: number; offset: number }
export type Contour = {
  hz: Float32Array
  confidence: Float32Array
  hop: number
  low: number
  median: number
  high: number
  voiced: number
}
export type Summary = {
  report: ReturnType<typeof inspect>
  peaks: Peaks
  levels: Peaks[]
  attacks: number[]
  pitch: Contour
  kind: 'mixed' | 'speech' | 'vocal' | 'quiet'
}
export function envelope(t: Track, span = 256, offset = 0, until = t.channels[0].length): Peaks {
  const length = Math.ceil((until - offset) / span),
    min = new Float32Array(length),
    max = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const j = offset + span * i,
      end = Math.min(until, j + span)
    for (const x of t.channels) {
      let a = min[i],
        b = max[i]
      for (let k = j; k < end; k++) {
        if (x[k] < a) a = x[k]
        if (x[k] > b) b = x[k]
      }
      min[i] = a
      max[i] = b
    }
  }
  return { min, max, span, offset }
}
// A bounded autocorrelation view for editing. RMVPE remains the RVC pitch source.
export function contour(t: Track): Contour {
  const r = 8000,
    x = resample(mono(t), t.rate, r)
  const hop = Math.max(160, Math.ceil(x.length / 45000))
  return detect(x, hop, Math.ceil(x.length / hop))
}
function detect(x: Float32Array, hop: number, n: number): Contour {
  const r = 8000
  const hz = new Float32Array(n),
    confidence = new Float32Array(n),
    corr = new Float32Array(146)
  for (let i = 0; i < n; i++) {
    const offset = i * hop,
      sz = Math.min(260, x.length - offset - 146)
    if (sz < 80) continue
    let mean = 0,
      energy = 0
    for (let k = 0; k < sz; k++) mean += x[offset + k] / sz
    for (let k = 0; k < sz; k++) energy += (x[offset + k] - mean) ** 2
    if (energy / sz < 1e-6) continue
    let hi = 0
    for (let d = 7; d <= 145; d++) {
      let cross = 0,
        late = 1e-12
      for (let k = 0; k < sz; k++) {
        const v = x[offset + k + d] - mean
        cross += v * (x[offset + k] - mean)
        late += v * v
      }
      const score = cross / Math.sqrt(energy * late)
      corr[d] = score
      if (score > hi) hi = score
    }
    for (let d = 8; d < 145; d++) {
      if (corr[d] < corr[d - 1] || corr[d] < corr[d + 1]) continue
      const left = corr[d - 1],
        right = corr[d + 1]
      const shift = clamp((0.5 * (left - right)) / (left + right - 2 * corr[d] || 1), -0.5, 0.5)
      // Compare the estimated peak, not the discrete grid, with later harmonics.
      // A period halfway between samples otherwise loses to its octave.
      const peak = corr[d] + 0.25 * (right - left) * shift
      if (peak < Math.max(0.55, 0.93 * hi)) continue
      hz[i] = r / (d + shift)
      confidence[i] = clamp(peak)
      break
    }
  }
  return describe(hz, confidence, hop / r)
}
function describe(hz: Float32Array, confidence: Float32Array, hop: number): Contour {
  const sorted = hz.filter((v) => v > 0).sort()
  const q = (n: number) => Math.round(sorted[Math.floor(sorted.length * n)] ?? 0)
  return {
    hz,
    confidence,
    hop,
    low: q(0.1),
    median: q(0.5),
    high: q(0.9),
    voiced: sorted.length / hz.length,
  }
}
function reduceWave(source: Peaks): Peaks {
  const n = Math.ceil(source.min.length / 4),
    min = new Float32Array(n),
    max = new Float32Array(n)
  for (let i = 0; i < source.min.length; i++) {
    const k = i >> 2
    min[k] = Math.min(min[k], source.min[i])
    max[k] = Math.max(max[k], source.max[i])
  }
  return { min, max, span: source.span * 4, offset: 0 }
}
export async function analyze(s: Source): Promise<Summary> {
  const key = 'analysis-aurora-5/' + s.id + '/' + s.kind + '/' + s.rate
  const saved = await cacheGet<Summary>(key)
  if (saved) return saved
  const reader = await ChunkedPCMStore.open(s),
    r = s.rate
  const peakN = Math.ceil(s.length / 256)
  const peaks: Peaks = {
    min: new Float32Array(peakN),
    max: new Float32Array(peakN),
    span: 256,
    offset: 0,
  }
  const energy = new IntegratedLoudness(r)
  const rate = 8000,
    frames = Math.round((s.length * rate) / r)
  const hop = Math.max(160, Math.ceil(frames / 45000)),
    n = Math.max(1, Math.ceil(frames / hop))
  const hz = new Float32Array(n),
    confidence = new Float32Array(n)
  const attacks: number[] = []
  const slice = Math.floor(Math.min(r * 10, 524288) / 256) * 256
  let loudest = -Infinity,
    peak = 0,
    noise = Infinity,
    music = 0,
    best = 0,
    lastRms = 0
  for (let pos = 0; pos < s.length; pos += slice) {
    const end = Math.min(pos + slice, s.length)
    const t = await reader.read(pos, end),
      info = inspect(t),
      wave = envelope(t)
    peaks.min.set(wave.min, pos / 256)
    peaks.max.set(wave.max, pos / 256)
    energy.push(t.channels)
    peak = Math.max(peak, info.peak)
    noise = Math.min(noise, info.noiseFloorDb)
    music += (info.songScore * (end - pos)) / s.length
    if (info.lufs > loudest) {
      loudest = info.lufs
      best = pos
    }
    const x = mono(t),
      win = Math.round(0.01 * r)
    for (let i = 0; i + win <= x.length; i += win) {
      let e = 0
      for (let j = i; j < i + win; j++) e += x[j] ** 2
      const rms = Math.sqrt(e / win),
        at = pos + i
      if (
        rms > 0.012 &&
        rms > lastRms * 1.8 &&
        at - (attacks.at(-1) ?? -r) > 0.075 * r &&
        attacks.length < 8192
      )
        attacks.push(at)
      lastRms = 0.6 * rms + 0.4 * lastRms
    }
  }
  // Exact output phase and 406-sample right context for the 8 kHz editor
  // autocorrelation. This read path does not supply the conversion F0.
  const band = Math.ceil((24 * r) / rate)
  for (let i = 0; i < n;) {
    const count = Math.min(n - i, Math.max(1, Math.floor(80000 / hop)))
    const sample = i * hop,
      until = Math.min(frames, (i + count) * hop + 406)
    if (until <= sample) break
    const lo = Math.max(0, Math.floor((sample * r) / rate) - band),
      hi = Math.min(s.length, Math.ceil((until * r) / rate) + band)
    const y = mono(await reader.read(lo, hi))
    const x = resample(y, r, rate, until - sample, sample, lo)
    const part = detect(x, hop, count)
    hz.set(part.hz, i)
    confidence.set(part.confidence, i)
    i += count
  }
  const pitch = describe(hz, confidence, hop / rate)
  best = Math.max(0, Math.min(best, s.length - 10 * r))
  const report = {
    peak,
    clipped: peak >= 0.999,
    noiseFloorDb: noise,
    lufs: energy.value(),
    songScore: music,
    isSong: music > 0.56,
    bestStartSec: best / r,
    bestEndSec: Math.min(s.length, best + 10 * r) / r,
  }
  const levels: Peaks[] = []
  let prev = peaks
  while (prev.min.length > 2048) {
    prev = reduceWave(prev)
    levels.push(prev)
  }
  const kind =
    report.peak < 0.0001
      ? 'quiet'
      : s.kind === 'signal'
        ? 'vocal'
        : s.kind === 'tts'
          ? 'speech'
          : report.isSong
            ? 'mixed'
            : pitch.voiced < 0.62
              ? 'speech'
              : 'vocal'
  const result: Summary = { report, peaks, levels, attacks, pitch, kind }
  await cachePut(
    key,
    result,
    peaks.min.byteLength * 3 + attacks.length * 8 + pitch.hz.byteLength * 2 + 512,
  )
  return result
}
