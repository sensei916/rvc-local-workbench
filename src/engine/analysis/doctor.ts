import FFT from 'fft.js'
import { check, clamp, lufs, mono, type PCM, type Track } from '../dsp'
import { defaults, suggest, type Controls } from '../pitch'
import type { Voice } from '../store'

export const presets = {
  natural: {
    indexRate: 0.35,
    protect: 0.12,
    rmsMixRate: 0.9,
    filterRadius: 1,
    registerAdaptation: 0.25,
  },
  smooth: {
    indexRate: 0.18,
    protect: 0.08,
    rmsMixRate: 0.78,
    filterRadius: 3,
    registerAdaptation: 0.7,
  },
  song: {
    indexRate: 0.3,
    protect: 0.15,
    rmsMixRate: 0.95,
    filterRadius: 1,
    registerAdaptation: 0.6,
  },
  subtle: {
    indexRate: 0.08,
    protect: 0.06,
    rmsMixRate: 0.35,
    filterRadius: 0,
    registerAdaptation: 0.1,
  },
}
export type Scene = keyof typeof presets
export function controls(o: Partial<Controls>) {
  const c = { ...defaults, ...o }
  for (const key of Object.keys(defaults) as (keyof Controls)[]) {
    const n = c[key],
      hi =
        key === 'pitch'
          ? 24
          : key === 'filterRadius'
            ? 7
            : key === 'protect'
              ? 0.5
              : 1
    if (
      !Number.isFinite(n) ||
      n < (key === 'pitch' ? -24 : 0) ||
      n > hi ||
      (key === 'filterRadius' && !Number.isInteger(n))
    )
      throw Error('CONTROL · ' + key)
  }
  return c
}
export function parameters(
  f0: PCM,
  v: Voice,
  isSong: boolean,
  scene: Scene = 'natural',
  override: Partial<Controls> = {},
) {
  if (!Object.hasOwn(presets, scene)) throw Error('SCENE')
  const pitched = f0.filter((f) => f > 0)
  const good = pitched.length >= 8 && pitched.length / f0.length >= 0.05
  const s = good
    ? suggest(f0, v.center, v.index, isSong)
    : {
        controls: { ...defaults, indexRate: v.index },
        source: 0,
        target: v.center,
        wide: false,
      }
  const p = presets[scene]
  return {
    ...s,
    reliable: good,
    controls: controls({
      ...s.controls,
      ...p,
      indexRate: Math.min(s.controls.indexRate, p.indexRate),
      protect: good ? p.protect : Math.max(0.18, p.protect),
      registerAdaptation: Math.max(
        s.controls.registerAdaptation,
        p.registerAdaptation,
      ),
      ...override,
    }),
  }
}
// Inspect spectral spread, simultaneous tonal peaks, stereo side energy and sustained activity.
// The classifier is advisory. Conversion always uses RMVPE, including short excerpts.
export function inspect(t: Track) {
  const { channels: c, rate: r } = t,
    x = mono(t),
    n = x.length,
    hop = Math.round(r / 10)
  if (
    !Number.isInteger(r) ||
    r < 8000 ||
    r > 192000 ||
    c.length > 2 ||
    c.some((a) => check(a).length !== n)
  )
    throw Error('TRACK')
  let peak = 0,
    side = 0,
    power = 0,
    best = 0,
    score = -1,
    sum = 0
  const blocks = Math.ceil(n / hop),
    energy = new Float64Array(blocks)
  for (let b = 0; b < blocks; b++) {
    const end = Math.min(n, (b + 1) * hop)
    for (let i = b * hop; i < end; i++) {
      const a = c[0][i],
        d = c[1]?.[i] ?? a
      peak = Math.max(peak, Math.abs(a), Math.abs(d))
      side += (a - d) ** 2
      energy[b] += (a * a + d * d) / 2
    }
    power += energy[b]
    energy[b] = Math.sqrt(energy[b] / hop)
    sum += energy[b] - (energy[b - 100] ?? 0)
    if (b >= 99 && sum > score) {
      best = (b - 99) * hop
      score = sum
    }
  }
  const sorted = energy.slice().sort(),
    floor = sorted[Math.floor(0.1 * blocks)],
    threshold = Math.max(0.0001, sorted[Math.floor(0.9 * blocks)] * 0.075)
  const fft = new FFT(2048),
    frame = new Float32Array(2048),
    out = new Float32Array(4096),
    powers = new Float64Array(1024)
  let music = 0,
    used = 0
  for (let b = 0; b < blocks; b += Math.max(1, Math.floor(blocks / 80))) {
    if (energy[b] < threshold) continue
    for (let i = 0; i < frame.length; i++)
      frame[i] =
        (x[b * hop + i] ?? 0) * (0.5 - 0.5 * Math.cos((i * Math.PI) / 1024))
    fft.realTransform(out, frame)
    let max = 0,
      bass = 0,
      mid = 0
    for (let i = 1; i < 1024; i++) {
      const f = (i * r) / 2048,
        z = out[2 * i] ** 2 + out[2 * i + 1] ** 2
      powers[i] = z
      max = Math.max(max, z)
      if (f > 35 && f < 145) bass += z
      if (f >= 145 && f < 4000) mid += z
    }
    let tones = 0
    for (let i = 2; i < 1023; i++)
      if (
        powers[i] > 0.025 * max &&
        powers[i] > powers[i - 1] &&
        powers[i] > powers[i + 1]
      )
        tones++
    if (tones >= 6 || (bass > 0.04 * mid && tones >= 3)) music++
    used++
  }
  const active = energy.filter((e) => e >= threshold).length / blocks
  const songScore = clamp(
    (used ? music / used : 0) * 0.62 +
      clamp((side / (power + 1e-18)) * 3) * 0.48 +
      active * 0.23,
  )
  const isSong = songScore > 0.56
  best = Math.min(best, Math.max(0, n - 10 * r))
  return {
    isSong,
    songScore,
    peak,
    clipped: peak >= 0.999,
    noiseFloorDb: 20 * Math.log10(Math.max(1e-9, floor)),
    lufs: lufs(c, r),
    bestStartSec: best / r,
    bestEndSec: Math.min(n, best + 10 * r) / r,
  }
}
export function advice(
  info: ReturnType<typeof inspect>,
  pitch: number,
  reliable: boolean,
) {
  const tips: { zh: string; en: string }[] = []
  if (info.clipped)
    tips.push({
      zh: '输入接近削波，请降低录音增益。',
      en: 'Near clipping. Lower the recording gain.',
    })
  if (info.noiseFloorDb > -43 && !info.isSong)
    tips.push({
      zh: '低电平段偏响，建议靠近麦克风。',
      en: 'Quiet passages are loud. Move closer to the mic.',
    })
  if (info.isSong)
    tips.push({
      zh: '可能含伴奏，建议翻唱模式。',
      en: 'Possible backing track. Try Song mode.',
    })
  if (!reliable)
    tips.push({
      zh: '有效基频不足，保留原调。',
      en: 'Insufficient pitched audio. Keep the original key.',
    })
  else {
    const p = (pitch > 0 ? '+' : '') + pitch
    tips.push({
      zh: '建议变调 ' + p + ' 半音。',
      en: 'Suggested shift ' + p + ' semitones.',
    })
  }
  return tips
}
