import { mono, clamp, resample, type Track } from '../dsp'
import { inspect } from './doctor'
import { cacheGet, cachePut, loadTrack } from '../../projects/store'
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
  const hop = Math.max(160, Math.ceil(x.length / 45000)),
    n = Math.ceil(x.length / hop)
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
      if (corr[d] < Math.max(0.55, 0.93 * hi) || corr[d] < corr[d - 1] || corr[d] < corr[d + 1])
        continue
      const left = corr[d - 1],
        right = corr[d + 1]
      const shift = clamp((0.5 * (left - right)) / (left + right - 2 * corr[d] || 1), -0.5, 0.5)
      hz[i] = r / (d + shift)
      confidence[i] = clamp(corr[d])
      break
    }
  }
  const sorted = hz.filter((v) => v > 0).sort()
  const q = (n: number) => Math.round(sorted[Math.floor(sorted.length * n)] ?? 0)
  return {
    hz,
    confidence,
    hop: hop / r,
    low: q(0.1),
    median: q(0.5),
    high: q(0.9),
    voiced: sorted.length / n,
  }
}
export async function analyze(s: Source): Promise<Summary> {
  const key = 'analysis-v3/' + s.id + '/' + s.kind
  const saved = await cacheGet<Summary>(key)
  if (saved) return saved
  const t = await loadTrack(s),
    report = inspect(t),
    peaks = envelope(t),
    pitch = contour(t)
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
  const result: Summary = { report, peaks, pitch, kind }
  await cachePut(key, result, peaks.min.byteLength * 2 + pitch.hz.byteLength * 2 + 512)
  return result
}
