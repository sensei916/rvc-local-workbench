import FFT from 'fft.js'
import { check, clamp, type PCM } from './dsp'
export const defaults = {
  pitch: 0,
  indexRate: 0.35,
  protect: 0.12,
  rmsMixRate: 1,
  filterRadius: 0,
  registerAdaptation: 0,
  registerPitch: 0,
}
export type Controls = typeof defaults
const median = (a: PCM) => {
  let b = a.slice().sort()
  return (b[b.length >> 1] + b[(b.length - 1) >> 1]) / 2
}
export function octaves(raw: PCM, c?: PCM) {
  let hz = check(raw).slice()
  if (!c) return hz
  for (let i = 1; i < hz.length - 1; i++) {
    const base = hz[i - 1],
      jump = (f: number) => 12 * Math.log2(f / base)
    if (!base || !hz[i] || Math.abs(jump(hz[i])) < 9) continue
    let dir = Math.sign(jump(hz[i])),
      j = i
    while (hz[j] && jump(hz[j]) * dir >= 9 && j - i <= 12) j++
    if (j - i > 12 || !hz[j] || Math.abs(jump(hz[j])) >= 9) continue
    const ids = (a: number, b: number) =>
      Array.from({ length: b - a }, (_, k) => k + a).filter((k) => hz[k])
    let l = ids(Math.max(0, i - 15), i),
      r = ids(j, Math.min(j + 15, hz.length))
    if (l.length < 4 || r.length < 4) continue
    const left = median(Float32Array.from(l, (k) => jump(hz[k]))),
      right = median(Float32Array.from(r, (k) => jump(hz[k])))
    const interval = median(hz.slice(i, j).map(jump)) - (left + right) / 2
    const confidence = c.slice(i, j).reduce((s, v) => s + v, 0) / (j - i)
    if (
      Math.abs(left - right) <= 2 &&
      Math.abs(interval - 12 * dir) <= 1 &&
      confidence < 0.6 &&
      confidence < median(Float32Array.from([...l, ...r], (k) => c[k])) - 0.1
    )
      for (let t = i; t < j; t++) hz[t] *= 2 ** -dir
    i = j - 1
  }
  return hz
}
export function adapt(hz: PCM, o: Controls) {
  const voiced = hz.filter((v) => v > 0),
    center = voiced.length ? median(voiced) : 1
  let last = -1,
    high = 0,
    offset = 0
  const st = new Float32Array(hz.length),
    index = st.slice(),
    protect = st.slice()
  hz.forEach((f, i) => {
    if (f > 0) {
      st[i] = 12 * Math.log2(f / center)
      for (let j = last + 1; j < i; j++)
        st[j] = last < 0 ? st[i] : st[last] + ((st[i] - st[last]) * (j - last)) / (i - last)
      last = i
    }
  })
  if (last >= 0) st.fill(st[last], last + 1)
  const f0 = hz.map((v, i) => {
    let m = 0
    for (let j = -20; j <= 20; j++) m += st[clamp(i + j, 0, hz.length - 1)] / 41
    const low = clamp((-m - 3) / 9)
    high = clamp(clamp((m - 2.5) / 6), high - 0.04, high + 0.04)
    index[i] = o.indexRate * (1 - o.registerAdaptation * Math.max(0.3 * low, 0.7 * high))
    protect[i] = o.protect * (1 - o.registerAdaptation * Math.max(0.4 * low, 0.65 * high))
    offset = clamp(2 * o.registerPitch * (low - high), offset - 0.05, offset + 0.05)
    if (v && o.filterRadius)
      v = median(
        hz.slice(Math.max(0, i - o.filterRadius), i + o.filterRadius + 1).filter((x) => x > 0),
      )
    return v * 2 ** ((offset + o.pitch) / 12)
  })
  return { f0, index, protect }
}
export function suggest(f0: PCM, target: number, rate: number, song: boolean) {
  let sorted = f0.filter((x) => x > 0).sort()
  if (sorted.length < 8) throw Error('NO_PITCH')
  const start = sorted[Math.floor(0.1 * sorted.length)],
    end = sorted[Math.floor(0.9 * sorted.length)],
    source = median(sorted)
  const wide = 12 * Math.log2(end / start) > 18,
    complex = wide || end > 600
  let pitch = target ? clamp(Math.round(12 * Math.log2(target / source)), -12, 12) : 0
  if (song)
    pitch = wide
      ? 0
      : clamp(
          pitch,
          Math.min(0, Math.ceil(12 * Math.log2(50 / start))),
          Math.max(0, Math.floor(12 * Math.log2(1000 / end))),
        )
  return {
    source,
    target,
    wide: song && wide,
    controls: {
      ...defaults,
      pitch,
      indexRate: Math.min(rate, complex ? 0.25 : 0.45),
      registerAdaptation: song && complex ? 0.6 : 0,
    },
  }
}
export function mel(x: PCM) {
  const n = Math.ceil((1 + Math.floor(x.length / 160)) / 160) * 160,
    arr = new Float32Array(128 * n)
  let fft = new FFT(1024),
    t = new Float32Array(1024),
    z = new Float32Array(2048),
    mag = new Float32Array(513)
  let edges = Float64Array.from({ length: 130 }, (_, i) => 730 * (8700 / 730) ** (i / 129) - 700)
  let win = t.map((_, i) => 0.5 - 0.5 * Math.cos((i * Math.PI) / 512))
  for (let i = 0; i * 160 <= x.length; i++) {
    for (let j = 0; j < 1024; j++) {
      let k = Math.abs(i * 160 + j - 512)
      t[j] = win[j] * (x[k < x.length ? k : 2 * x.length - 2 - k] ?? 0)
    }
    fft.realTransform(z, t)
    for (let j = 0; j < 513; j++) mag[j] = Math.hypot(z[2 * j], z[2 * j + 1])
    for (let b = 0; b < 128; b++) {
      const l = edges[b],
        m = edges[b + 1],
        r = edges[b + 2]
      let sum = 0
      for (let j = Math.ceil(l / 15.625); j * 15.625 < r && j < 513; j++) {
        const f = j * 15.625
        sum += mag[j] * Math.min((f - l) / (m - l), (r - f) / (r - m))
      }
      arr[b * n + i] = Math.log(Math.max(1e-5, (2 * sum) / (r - l)))
    }
  }
  return arr
}
export function decodePitch(data: PCM, dims: readonly number[], frames: number) {
  check(data)
  const f0 = new Float32Array(frames),
    conf = f0.slice()
  if (dims.length === 2 && data.length >= frames)
    return {
      f0: data.slice(0, frames).map((f) => (f >= 40 && f <= 2000 ? f : 0)),
      conf: conf.fill(1),
    }
  if (dims.length !== 3 || !dims.includes(360) || data.length < 360 * frames) throw Error('RMVPE')
  for (let i = 0; i < frames; i++) {
    const bin = (k: number) => (dims[2] === 360 ? data[i * 360 + k] : data[k * dims[2] + i])
    let max = 0
    for (let k = 1; k < 360; k++) if (bin(k) > bin(max)) max = k
    conf[i] = bin(max)
    if (conf[i] <= 0.03) continue
    let sum = 0,
      value = 0
    for (let k = Math.max(0, max - 4); k <= Math.min(359, max + 4); k++) {
      sum += bin(k)
      value += bin(k) * k
    }
    f0[i] = 10 * 2 ** ((1997.379408437619 + (20 * value) / sum) / 1200)
  }
  return { f0: check(f0), conf }
}
export function codebook(raw: ArrayBuffer) {
  if (raw.byteLength < 16) throw Error('PPRI')
  const v = new DataView(raw),
    n = v.getUint32(8, true),
    d = v.getUint32(12, true)
  if (
    // Publisher writes ASCII PPRI. Older Vela exports wrote the integer in
    // little endian. Both spellings have the same versioned binary payload.
    (v.getUint32(0, false) !== 0x50505249 && v.getUint32(0, true) !== 0x50505249) ||
    v.getUint32(4, true) !== 1 ||
    n < 1 ||
    n > 1024 ||
    ![256, 768].includes(d) ||
    raw.byteLength !== 16 + 4 * d * n
  )
    throw Error('PPRI')
  return { d, n, centers: check(new Float32Array(raw, 16)) }
}
export function neighbors(query: PCM, book: ReturnType<typeof codebook>) {
  const { n, d, centers } = book
  if (check(query).length !== d) throw Error('DIM')
  // Sorted insertion is stable for equal distances and never mutates the
  // order of terms in either the distance or weighted-feature reductions.
  const distances = new Float64Array(8)
  const offsets = new Uint32Array(8)
  let count = 0
  for (let i = 0; i < n; i++) {
    const offset = i * d
    let dist = 0
    for (let j = 0; j < d; j++) dist += (query[j] - centers[offset + j]) ** 2
    if (count === 8 && dist >= distances[7]) continue
    let k = Math.min(count, 7)
    while (k > 0 && dist < distances[k - 1]) {
      distances[k] = distances[k - 1]
      offsets[k] = offsets[k - 1]
      k--
    }
    distances[k] = dist
    offsets[k] = offset
    count = Math.min(8, count + 1)
  }
  const min = distances[0]
  let sum = 0
  for (let i = 0; i < count; i++) {
    const weight = min === 0 ? Number(distances[i] === 0) : (min / distances[i]) ** 2
    distances[i] = weight
    sum += weight
  }
  const output = new Float32Array(d)
  for (let j = 0; j < d; j++) {
    let v = 0
    for (let i = 0; i < count; i++) v += centers[offsets[i] + j] * distances[i]
    output[j] = v / sum
  }
  return check(output)
}

// Bound retrieval displacement relative to the original feature norm, even at indexRate=1.
export function safeNeighbor(query: PCM, book: ReturnType<typeof codebook>) {
  const target = neighbors(query, book)
  let energy = 0,
    delta = 0
  for (let i = 0; i < query.length; i++) {
    energy += query[i] * query[i]
    delta += (target[i] - query[i]) ** 2
  }
  const scale = Math.min(1, Math.sqrt((energy * 1.44 + query.length * 1e-12) / (delta + 1e-30)))
  return scale === 1 ? target : check(query.map((v, i) => v + scale * (target[i] - v)))
}
