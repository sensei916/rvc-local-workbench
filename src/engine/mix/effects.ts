import FFT from 'fft.js'
import { amp, clamp, check, peak, lufs, limit, resample, type Track, type PCM } from '../dsp'
import type { FX, Meter, Project } from '../../timeline/model'
const db = (v: number) => 20 * Math.log10(Math.max(v, 1e-9))
function filter(r: number, f: number, q: number, gain: number, hp = false, lp = false) {
  const w = (2 * Math.PI * clamp(f, 10, r * 0.47)) / r,
    c = Math.cos(w),
    alpha = Math.sin(w) / (2 * q),
    a = 10 ** (gain / 40)
  const b = lp
    ? [(1 - c) / 2, 1 - c, (1 - c) / 2]
    : hp
      ? [(1 + c) / 2, -1 - c, (1 + c) / 2]
      : [1 + alpha * a, -2 * c, 1 - alpha * a]
  const a0 = hp || lp ? 1 + alpha : 1 + alpha / a,
    a1 = (-2 * c) / a0,
    a2 = (hp || lp ? 1 - alpha : 1 - alpha / a) / a0
  const b0 = b[0] / a0,
    b1 = b[1] / a0,
    b2 = b[2] / a0
  let z1 = 0,
    z2 = 0
  return (x: PCM) => {
    for (let i = 0; i < x.length; i++) {
      const value = b0 * x[i] + z1
      z1 = b1 * x[i] - a1 * value + z2
      z2 = b2 * x[i] - a2 * value
      x[i] = value
    }
  }
}
function dynamics(r: number, o: FX) {
  const comp = o.on.includes('compress'),
    gate = o.on.includes('gate')
  if (!comp && !gate) return (_c: PCM[]) => {}
  const attack = 1 - Math.exp(-1 / (0.006 * r)),
    release = 1 - Math.exp(-1 / (0.11 * r))
  let power = 0,
    g = 1
  return (c: PCM[]) => {
    for (let i = 0; i < c[0].length; i++) {
      const v = Math.max(Math.abs(c[0][i]), Math.abs(c[1]?.[i] ?? 0))
      power += (v * v - power) * (v * v > power ? attack : release)
      const level = 10 * Math.log10(power + 1e-12)
      const reduction = comp ? clamp((level - o.compress) * 0.6, 0, 24) : 0
      const closed = gate ? clamp((o.gate - level) * 1.4, 0, 32) : 0
      const target = amp(-reduction - closed)
      g += (target - g) * (target < g ? attack : release)
      for (const x of c) x[i] *= g
    }
  }
}
function echo(r: number, time: number, amount: number, feedback: number) {
  const delay = Math.max(1, Math.round(time * r)),
    ring = new Float32Array(delay)
  let k = 0
  return (x: PCM) => {
    for (let i = 0; i < x.length; i++, k = (k + 1) % delay) {
      const late = ring[k]
      ring[k] = x[i] + late * feedback
      x[i] += amount * late
    }
  }
}
function room(r: number, wet: number, channel: number) {
  const comb = [0.0297, 0.0371, 0.0411, 0.0437].map((t) => ({
    ring: new Float32Array(Math.round((t + 0.00047 * channel) * r)),
    pos: 0,
    damp: 0,
  }))
  const diffusion = [0.005, 0.0017].map((t) => ({
    ring: new Float32Array(Math.round(t * r)),
    pos: 0,
  }))
  return (x: PCM) => {
    const out = new Float32Array(x.length)
    for (const h of comb) {
      let { pos, damp } = h
      const { ring } = h
      for (let i = 0; i < x.length; i++, pos = (pos + 1) % ring.length) {
        const late = ring[pos]
        damp += 0.54 * (late - damp)
        ring[pos] = x[i] + damp * 0.69
        out[i] += late * 0.22
      }
      h.pos = pos
      h.damp = damp
    }
    for (const h of diffusion) {
      let { pos } = h
      const { ring } = h
      for (let i = 0; i < x.length; i++, pos = (pos + 1) % ring.length) {
        const y = ring[pos] - 0.5 * out[i]
        ring[pos] = out[i] + y * 0.5
        out[i] = y
      }
      h.pos = pos
    }
    for (let i = 0; i < x.length; i++) x[i] += out[i] * wet
  }
}
// One instance per bus. IIR history, detector, comb delay and stereo links carry
// over every page exactly as they do in a contiguous render.
export function effectProcessor(r: number, o: FX) {
  if (o.bypass || !o.on.length) return (ch: PCM[]) => ch
  const det = dynamics(r, o)
  const channels = [0, 1].map((channel) => {
    const hp = o.on.includes('hp') ? filter(r, o.hp, 0.707, 0, true) : null,
      lp = o.on.includes('lp') ? filter(r, o.lp ?? 16500, 0.707, 0, false, true) : null,
      eq = o.on.includes('eq') ? filter(r, o.eqHz, o.eqQ, o.eqDb) : null,
      de = o.on.includes('deess') ? filter(r, 4900, 0.707, 0, true) : null,
      delay = o.on.includes('delay') ? echo(r, o.delayMs / 1000, o.delay, 0.29) : null,
      space = o.on.includes('reverb') ? room(r, o.reverb, channel) : null
    let env = 0
    return {
      pre(x: PCM) {
        hp?.(x)
        lp?.(x)
        eq?.(x)
        if (de) {
          const hi = x.slice()
          de(hi)
          for (let i = 0; i < x.length; i++) {
            const v = Math.abs(hi[i])
            env += (v - env) * (v > env ? 0.03 : 0.0008)
            x[i] -= hi[i] * clamp((env - 0.012) * 12) * o.deess
          }
        }
      },
      post(x: PCM) {
        if (o.on.includes('saturate')) {
          const drive = 1 + o.saturate * 5
          for (let i = 0; i < x.length; i++)
            x[i] += (Math.tanh(x[i] * drive) / drive - x[i]) * o.saturate
        }
        delay?.(x)
        space?.(x)
        check(x)
      },
    }
  })
  return (ch: PCM[]) => {
    ch.forEach((x, i) => channels[i].pre(x))
    det(ch)
    ch.forEach((x, i) => channels[i].post(x))
    return ch
  }
}
export function effects(ch: PCM[], r: number, o: FX) {
  return effectProcessor(r, o)(ch)
}
export function applyMaster(t: Track, m: Project['master']): Track {
  const rate = t.rate
  let ch = effects(t.channels, rate, m.fx)
  if (m.normalize) {
    const current = lufs(ch, rate)
    const gain = current <= -70 ? 1 : amp(clamp(m.target - current, -24, 18))
    for (const a of ch) for (let i = 0; i < a.length; i++) a[i] *= gain
  }
  if (m.limit) ch = limit(ch, rate, m.ceiling)
  return { channels: ch, rate }
}
export function measure(t: Track): Meter {
  const { channels: c, rate: r } = t
  let max = 0,
    clips = 0
  for (const x of c)
    for (let i = 0; i < x.length; i++) {
      const v = Math.abs(x[i])
      max = Math.max(max, v)
      if (v >= 1) clips++
    }
  const fft = new FFT(2048),
    frame = new Float32Array(2048),
    out = fft.createComplexArray()
  const bins = Array(40).fill(0),
    n = Math.min(40, Math.ceil(c[0].length / 2048))
  for (let k = 0; k < n; k++) {
    const from = Math.round((Math.max(0, c[0].length - 2048) * k) / Math.max(1, n - 1))
    for (let i = 0; i < 2048; i++)
      frame[i] = (c[0][from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 2047))
    fft.realTransform(out, frame)
    for (let i = 1; i < 1024; i++) {
      const f = (i * r) / 2048,
        b = Math.floor((40 * Math.log(f / 30)) / Math.log(r / 2 / 30))
      if (b >= 0 && b < 40)
        bins[b] = Math.max(bins[b], Math.hypot(out[2 * i], out[2 * i + 1]) / 512)
    }
  }
  return { lufs: lufs(c, r), peak: db(max), truePeak: db(peak(c)), clips, spectrum: bins.map(db) }
}
// WSOLA uses a shared correlation offset on all channels, preserving stereo and pitch.
export function stretch(t: Track, speed: number) {
  if (speed === 1) return t
  const input = t.channels,
    rate = t.rate,
    length = input[0].length,
    frames = Math.round(length / speed)
  const hop = Math.min(Math.round(rate * 0.022), Math.floor(length / 4))
  if (hop < 16)
    return {
      rate,
      channels: input.map((x) => resample(x, rate, Math.round(rate / speed), Math.max(1, frames))),
    }
  const output = input.map(() => new Float32Array(frames))
  const radius = Math.round(hop * 0.48),
    stride = Math.max(1, Math.floor(rate / 11025))
  for (let dest = 0; dest < frames; dest += hop) {
    const expected = Math.round(dest * speed),
      target = Math.max(0, Math.min(expected, length - hop)),
      l = Math.min(hop, frames - dest)
    let best = target,
      score = -2
    if (dest) {
      const test = (i: number) => {
        let a = 1e-16,
          b = 1e-16,
          z = 0
        for (let j = 0; j < l; j += stride) {
          const u = output[0][dest + j],
            v = input[0][i + j]
          a += u * u
          b += v * v
          z += u * v
        }
        const s = z / Math.sqrt(a * b) - (0.04 * Math.abs(i - target)) / radius
        if (s > score) {
          best = i
          score = s
        }
      }
      for (
        let i = Math.max(0, target - radius);
        i <= Math.min(target + radius, length - hop);
        i += stride * 2
      )
        test(i)
      const coarse = best
      for (
        let i = Math.max(0, coarse - 2 * stride);
        i <= Math.min(coarse + 2 * stride, length - hop);
        i++
      )
        test(i)
    }
    for (let i = 0; i < 2 * hop && i + dest < frames; i++) {
      const w = dest && i < hop ? 0.5 - 0.5 * Math.cos((Math.PI * i) / hop) : 1
      for (let c = 0; c < input.length; c++)
        output[c][dest + i] = output[c][dest + i] * (1 - w) + (input[c][best + i] ?? 0) * w
    }
  }
  return { rate, channels: output }
}
