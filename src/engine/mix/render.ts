import { amp, cosine, resample, type Track } from '../dsp'
import { effects, applyMaster, stretch, measure } from './effects'
import {
  audible,
  seconds,
  durationTick,
  lengthSeconds,
  validateProject,
  type Source,
  type NativeResult,
  type Project,
  type Clip,
} from '../../timeline/model'
import { loadTrack, persistTrack } from '../../projects/store'
import type { Progress } from '../store'
export type Parts = Record<string, NativeResult>
async function buses(p: Project, results: Parts, on: Progress, keepStems: boolean) {
  validateProject(p)
  const lanes = audible(p)
  if (!lanes.length) throw Error('NO AUDIBLE TRACK')
  const src = new Map(p.sources.map((s) => [s.id, s]))
  const original = (c: Clip) => src.get(c.source)!
  const rates = lanes.flatMap((t) =>
    t.clips.map((c) => (c.voice ? results[c.id]?.vocal.rate : original(c).rate)),
  )
  if (rates.some((r) => !r)) throw Error('MISSING RENDER')
  const rate = p.master.rate || Math.max(...rates),
    n = Math.round(lengthSeconds(p) * rate)
  const memory = (globalThis.navigator as Navigator & { deviceMemory?: number })?.deviceMemory || 4
  if (!n || n > Math.min(96000000, ((memory < 4 ? 384 : 1536) * 1024 ** 2) / 44))
    throw Error('MIX MEMORY')
  const stereo = () => [new Float32Array(n), new Float32Array(n)]
  const sum = stereo(),
    stems: Source[] = []
  let send: Float32Array[] | undefined
  for (const [row, lane] of lanes.entries()) {
    const bus = stereo()
    for (const clip of lane.clips) {
      const native = results[clip.id]
      let t: Track
      if (clip.voice) {
        if (!native) throw Error('MISSING RENDER')
        const vocal = await loadTrack(native.vocal)
        if (clip.includeBacking && native.backing) {
          const back = await loadTrack(native.backing)
          if (back.rate !== vocal.rate || back.channels[0].length !== vocal.channels[0].length)
            throw Error('BACKING LENGTH')
          const g = amp(clip.backingDb)
          t = {
            rate: back.rate,
            channels: back.channels.map((x) => x.map((v, i) => v * g + vocal.channels[0][i])),
          }
        } else t = vocal
      } else {
        const raw = await loadTrack(original(clip))
        t = { rate: raw.rate, channels: raw.channels.map((x) => x.subarray(clip.from, clip.until)) }
      }
      t = stretch(t, clip.speed)
      const from = Math.round(seconds(clip.at) * rate),
        count = Math.min(n - from, Math.round(seconds(durationTick(p, clip)) * rate))
      if (count <= 0) continue
      const channels = t.channels.map((x) =>
        t.rate === rate && x.length === count ? x : resample(x, t.rate, rate, count),
      )
      const fadeIn = (clip.fadeIn * rate) / 1000,
        fadeOut = (clip.fadeOut * rate) / 1000,
        gain = amp(clip.gain)
      for (let i = 0; i < count; i++) {
        const g =
          gain *
          (fadeIn && i < fadeIn ? cosine(i / fadeIn) : 1) *
          (fadeOut && count - 1 - i < fadeOut ? cosine((count - 1 - i) / fadeOut) : 1)
        bus[0][from + i] += channels[0][i] * g
        bus[1][from + i] += (channels[1] ?? channels[0])[i] * g
      }
    }
    effects(bus, rate, lane.fx)
    const group = p.groups.find((g) => g.id === lane.group)
    const gain = amp(lane.gain + (group?.gain ?? 0))
    if (lane.send && !send) send = stereo()
    for (let c = 0; c < 2; c++) {
      const g = gain * Math.cos((Math.max(0, lane.pan * (c === 0 ? 1 : -1)) * Math.PI) / 2)
      const x = bus[c]
      for (let i = 0; i < n; i++) {
        sum[c][i] += x[i] *= g
        if (lane.send && send) send[c][i] += x[i] * lane.send
      }
    }
    if (keepStems) stems.push(await persistTrack({ rate, channels: bus }, lane.name, 'vocal'))
    on('arrange', (row + 1) / lanes.length, lane.name)
  }
  if (send) {
    const dry = send.map((x) => x.slice())
    effects(send, rate, { ...p.master.fx, on: ['reverb'], reverb: 1, bypass: false })
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) sum[k][i] += send[k][i] -= dry[k][i]
    if (keepStems)
      stems.push(await persistTrack({ rate, channels: send }, 'Room return', 'backing'))
  }
  return { rate, sum, stems }
}
// Arrangement monitoring is explicitly labelled as original tracks. It never writes a
// converted result or substitutes audio for a selected voice during final rendering.
export async function monitorArrangement(raw: Project, on: Progress) {
  const p = structuredClone(raw)
  for (const lane of p.tracks) for (const c of lane.clips) c.voice = ''
  const { sum, rate } = await buses(p, {}, on, false)
  effects(sum, rate, p.master.fx)
  let peak = 0
  for (const ch of sum) for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]))
  if (peak > 0.98) for (const ch of sum) for (let i = 0; i < ch.length; i++) ch[i] *= 0.98 / peak
  return { channels: sum, rate }
}
export async function renderTimeline(p: Project, results: Parts, on: Progress) {
  const { sum, rate, stems } = await buses(p, results, on, true)
  on('mix', 0.1)
  const out = applyMaster({ rate, channels: sum }, p.master)
  on('mix', 0.72)
  const meter = measure(out)
  const master = await persistTrack(out, p.title + ' · Master', 'mix')
  on('mix', 1)
  return { master, stems, meter }
}
