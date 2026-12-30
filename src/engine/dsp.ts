import { peakMeter } from './runtime/peak-meter'
export type PCM = Float32Array
export type Track = { rate: number; channels: PCM[] }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const amp = (db: number) => 10 ** (db / 20)
export function check(x: PCM) {
  if (!x.length) throw Error('PCM')
  for (let i = 0; i < x.length; i++) if (!Number.isFinite(x[i])) throw Error('PCM')
  return x
}
const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x))
// Reuse filters between pages and channels. A maximum of four rate pairs
// and 128K f64 coefficients per pair keeps even unusual rates bounded.
const banks = new Map<string, Map<number, Float64Array>>()
function phaseBank(from: number, to: number, width: number) {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from <= 0 || to <= 0)
    return new Map<number, Float64Array>()
  let a = from,
    b = to
  while (b > 0) {
    const r = a % b
    a = b
    b = r
  }
  if (to / a > 1024 || (to / a) * width * 2 > 131072) return new Map<number, Float64Array>()
  const id = from + '/' + to
  const bank = banks.get(id) ?? new Map<number, Float64Array>()
  banks.delete(id)
  if (banks.size >= 4) banks.delete(banks.keys().next().value!)
  banks.set(id, bank)
  return bank
}
export function resample(
  x: PCM,
  from: number,
  to: number,
  n = Math.round((x.length * to) / from),
  outputStart = 0,
  inputStart = 0,
): PCM {
  if (from === to && x.length === n && outputStart === inputStart) return x.slice()
  const scale = Math.min(1, to / from),
    width = Math.ceil(24 / scale),
    bank = phaseBank(from, to, width)
  const y = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const absolute = (i + outputStart) * from,
      pos = Math.floor(absolute / to) - inputStart,
      phase = absolute % to
    let b = bank.get(phase)
    if (!b) {
      b = Float64Array.from({ length: width * 2 }, (_, j) => {
        let d = j - width + 1 - phase / to
        return scale * sinc(scale * d) * sinc(d / width)
      })
      const sum = b.reduce((s, v) => s + v, 0)
      for (let j = 0; j < b.length; j++) b[j] /= sum
      if (bank.size < 4096 && (bank.size + 1) * b.length <= 131072) bank.set(phase, b)
    }
    let v = 0
    const start = pos - width + 1
    if (start >= 0 && start + b.length <= x.length) {
      for (let j = 0; j < b.length; j++) v += b[j] * x[start + j]
    } else {
      for (let j = 0; j < b.length; j++) v += b[j] * (x[start + j] ?? 0)
    }
    y[i] = v
  }
  return check(y)
}
export function mono({ channels: c }: Track): PCM {
  if (c.length === 1) return c[0]
  const y = new Float32Array(c[0].length)
  for (let i = 0; i < y.length; i++) y[i] = (c[0][i] + c[1][i]) / 2
  return y
}
export function repair(x: PCM) {
  const out = check(x).slice()
  for (let i = 2; i < x.length - 2; i++) {
    if (Math.abs(x[i]) < 0.995) continue
    let end = i
    while (end < x.length && Math.abs(x[end]) >= 0.995) end++
    const w = end - i + 1,
      part = x.subarray(i, end)
    if (w >= 3 && w <= 25 && end + 1 < x.length && Math.max(...part) - Math.min(...part) <= 0.008) {
      const a = x[i - 1],
        b = x[end],
        u = clamp(a - x[i - 2], -0.2, 0.2),
        v = clamp(x[end + 1] - b, -0.2, 0.2)
      for (let j = 1; j < w; j++) {
        const t = j / w
        out[i + j - 1] = a + (b - a) * t * t * (3 - 2 * t) + w * t * (1 - t) * ((1 - t) * u - t * v)
      }
    }
    i = end - 1
  }
  const err = (i: number) => Math.abs(x[i] - (x[i - 1] + x[i + 1]) / 2)
  for (let i = 16; i < x.length - 16; i++) {
    if (
      err(i) > 0.18 &&
      Math.abs(x[i - 1] - x[i + 1]) < Math.max(0.06, 0.35 * err(i)) &&
      err(i) > 8 * Float32Array.from({ length: 31 }, (_, k) => err(i - 15 + k)).sort()[15]
    ) {
      out[i] = (x[i - 1] + x[i + 1]) / 2
      i += 2
    }
  }
  return out
}
function levels(x: PCM, block: number) {
  return Float32Array.from({ length: Math.ceil(x.length / block) }, (_, i) => {
    let s = 0,
      end = Math.min(x.length, (i + 1) * block)
    for (let j = i * block; j < end; j++) s += x[j] ** 2
    return 10 * Math.log10(1e-20 + s / (end - i * block))
  })
}
export function gate(source: PCM, audio: PCM, rate: number) {
  if (check(source).length !== check(audio).length) throw Error('LENGTH')
  const out = audio.slice(),
    hop = Math.round(rate / 100),
    db = levels(source, hop)
  for (let i = 0; i < db.length;) {
    if (db[i] > -120) {
      i++
      continue
    }
    let j = i
    while (j < db.length && db[j] <= -120) j++
    if (!i || j === db.length) {
      out.fill(0, i * hop, Math.min(out.length, j * hop))
      i = j
      continue
    }
    const start = (i + 18) * hop,
      end = (j - 18) * hop
    for (let k = start; k < end; k++) {
      let d = Math.min(start ? k - start : Infinity, end === out.length ? Infinity : end - 1 - k)
      out[k] *= 0.5 + 0.5 * Math.cos(Math.PI * clamp(d / (hop * 3)))
    }
    i = j
  }
  return out
}
function biquad(x: PCM, b: number[], a: number[], state?: number[]) {
  let [x1, x2, y1, y2] = state ?? [0, 0, 0, 0]
  const result = new Float32Array(x.length)
  for (let i = 0; i < x.length; i++) {
    const s = x[i]
    const y = b[0] * s + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2
    x2 = x1
    x1 = s
    y2 = y1
    y1 = y
    result[i] = y
  }
  if (state) {
    state[0] = x1
    state[1] = x2
    state[2] = y1
    state[3] = y2
  }
  return result
}
function band(x: PCM, rate: number, lo: number, hi: number): PCM {
  let y = x
  for (const f of [lo, hi])
    for (const q of [0.5411961, 1.306563]) {
      const k = Math.tan((Math.PI * f) / rate),
        d = 1 + k / q + k * k,
        b = f === lo ? [1, -2, 1] : [k * k, 2 * k * k, k * k],
        a = [(2 * (k * k - 1)) / d, (1 - k / q + k * k) / d]
      for (let i = 0; i < 2; i++)
        y = biquad(
          y,
          b.map((v) => v / d),
          a,
        ).reverse()
    }
  return y
}
function interp(x: PCM, t: number) {
  t = clamp(t, 0, x.length - 1)
  const i = Math.floor(t)
  return x[i] + ((x[i + 1] ?? x[i]) - x[i]) * (t - i)
}
export function harsh(src: PCM, x: PCM, r: number) {
  const h = Math.round(r / 400),
    hf = band(x, r, 4000, 10000),
    total = levels(x, h),
    ref = levels(src, h)
  const mh = levels(band(x, r, 300, 3000), h),
    ms = levels(band(src, r, 300, 3000), h)
  const hi = levels(hf, h),
    hs = levels(band(src, r, 4000, 10000), h)
  const noise = total.slice().sort()[Math.floor(0.95 * total.length)] - 45
  const excess = hi.map((v, i) =>
    total[i] > noise && mh[i] > total[i] - 6 && ms[i] > ref[i] - 6
      ? clamp(v - mh[i] - hs[i] + ms[i] - 4, 0, 4)
      : 0,
  )
  let state = 0
  const cuts = excess.map((_, i) => {
    const goal = Math.max(...excess.subarray(i, i + 5))
    state += (goal - state) * (1 - Math.exp(-h / r / (goal > state ? 0.01 : 0.12)))
    return state
  })
  if (!cuts.some((v) => v > 0.5)) return x.slice()
  return check(x.map((v, i) => v + hf[i] * (amp(-interp(cuts, i / h - 0.5)) - 1)))
}
export function finish(src: PCM, x: PCM, r: number, rmsMixRate: number) {
  let out = harsh(src, repair(x), r)
  if (rmsMixRate < 1) {
    const h = r / 4,
      a = levels(src, h),
      b = levels(out, h)
    const gain = b.map((v, i) => (v < -90 ? 0 : clamp(a[i] - v, -18, 18) * (1 - rmsMixRate)))
    out = out.map((v, i) => v * amp(interp(gain, i / h - 0.5)))
  }
  return gate(src, out, r)
}
export function weighted(x: PCM, r: number, state?: number[][]) {
  let k = Math.tan((Math.PI * 1681.974450955533) / r),
    q = 0.7071752369554196,
    d = 1 + k / q + k * k
  const g = amp(3.999843853973347),
    v = g ** 0.4996667741545416
  const a = () => [(2 * (k * k - 1)) / d, (1 - k / q + k * k) / d]
  const shelf = biquad(
    x,
    [(g + (v * k) / q + k * k) / d, (2 * (k * k - g)) / d, (g - (v * k) / q + k * k) / d],
    a(),
    state?.[0],
  )
  k = Math.tan((Math.PI * 38.13547087602444) / r)
  q = 0.5003270373238773
  d = 1 + k / q + k * k
  return check(biquad(shelf, [1, -2, 1], a(), state?.[1]))
}
export function lufs(c: PCM[], r: number) {
  const hop = Math.round(r / 10),
    n = Math.floor(c[0].length / hop)
  if (n < 4) return -70
  const e = new Float64Array(n)
  for (const x of c) {
    const y = weighted(check(x), r)
    for (let i = 0; i < n * hop; i++) e[Math.floor(i / hop)] += (y[i] * y[i]) / hop
  }
  const db = (x: number) => 10 * Math.log10(x) - 0.691
  const blocks = e
    .slice(3)
    .map((v, i) => (v + e[i] + e[i + 1] + e[i + 2]) / 4)
    .filter((v) => db(v) > -70)
  if (!blocks.length) return -70
  const mean = (x: Float64Array) => x.reduce((s, v) => s + v, 0) / x.length,
    threshold = mean(blocks) * 0.1
  return db(mean(blocks.filter((v) => v > threshold)))
}
// Symmetric 4x polyphase interpolation, evaluated at the original time origin.
const taps = [0.25, 0.5, 0.75].map((p) => {
  let h = Float64Array.from({ length: 32 }, (_, i) => sinc(i - 15 - p) * sinc((i - 15 - p) / 16))
  let s = h.reduce((a, v) => a + v, 0)
  return h.map((v) => v / s)
})
export function peaks(c: PCM[]) {
  const p = new Float32Array(c[0].length)
  for (const x of c) if (check(x).length !== p.length) throw Error('LENGTH')
  const meter = peakMeter(taps)
  if (meter) {
    meter(c, p)
    return check(p)
  }
  for (const x of c) {
    // The three phases share one source read. Each sum keeps the original
    // tap order, including the original zero padding at signal boundaries.
    const [a, b, c] = taps
    for (let i = 0; i < p.length; i++) {
      let v0 = 0,
        v1 = 0,
        v2 = 0
      if (i >= 15 && i + 16 < p.length) {
        for (let k = 0; k < 32; k++) {
          const sample = x[i - 15 + k]
          v0 += a[k] * sample
          v1 += b[k] * sample
          v2 += c[k] * sample
        }
      } else {
        for (let k = 0; k < 32; k++) {
          const sample = x[i - 15 + k] ?? 0
          v0 += a[k] * sample
          v1 += b[k] * sample
          v2 += c[k] * sample
        }
      }
      p[i] = Math.max(p[i], Math.abs(x[i]), Math.abs(v0), Math.abs(v1), Math.abs(v2))
    }
  }
  return check(p)
}
function maximum(p: PCM) {
  let best = 0
  for (let i = 0; i < p.length; i++) best = Math.max(best, p[i])
  return best
}
export const peak = (c: PCM[]) => maximum(peaks(c))
function boundedLimit(c: PCM[], r: number, ceiling = -1.005) {
  const cap = amp(ceiling)
  if (!Number.isFinite(r) || r < 8000) throw Error('RATE')
  const p = peaks(c),
    look = Math.round(0.005 * r),
    release = 1 - Math.exp(-1 / (0.08 * r))
  if (maximum(p) <= cap) return { channels: c.map((x) => x.slice()), verified: true }
  let future = 0,
    state = 1
  for (let i = p.length - 1; i >= 0; i--) {
    future = Math.max(p[i], future - cap / look)
    p[i] = future
  }
  for (let i = 0; i < p.length; i++) {
    state = Math.min(state + (1 - state) * release, cap / Math.max(p[i], cap))
    p[i] = state
  }
  const out = c.map((x) => x.map((v, i) => v * p[i]))
  const correction = Math.min(1, cap / peak(out))
  if (correction === 1) return { channels: out, verified: true }
  return { channels: out.map((x) => check(x.map((v) => v * correction))), verified: false }
}
export function limit(c: PCM[], r: number, ceiling = -1.005): PCM[] {
  return boundedLimit(c, r, ceiling).channels
}
export function master(c: PCM[], r: number, ref?: PCM[]) {
  const target = ref ? lufs(ref, r) : null
  const match = target !== null && target !== -70
  let out = c,
    reading = match ? lufs(c, r) : 0,
    verified = false
  for (let i = 0; i < 4; i++) {
    const gain = amp(match ? clamp(target - reading, -36, 36) : 0)
    const pass = boundedLimit(gain === 1 ? out : out.map((x) => x.map((v) => v * gain)), r)
    out = pass.channels
    verified = pass.verified
    if (!match) break
    reading = lufs(out, r)
    if (Math.abs(reading - target) < 0.0015) break
  }
  // The last FIR result covers the exact returned samples unless an
  // additional gain correction was applied after that measurement.
  if (!verified && peak(out) > amp(-1)) throw Error('LIMITER')
  return out
}
export const cosine = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x))
