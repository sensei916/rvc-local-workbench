import { amp, clamp, cosine, peaks, resample } from '../dsp'
import { effectProcessor } from './effects'
import { SpectralMapper } from '../palette/spectral'
import { expression } from '../../timeline/phrases'
import { StreamMeter } from './meters'
import { stretchInput, type ClipInput } from './stretch-stream'
import {
  audible,
  pitchPlan,
  seconds,
  durationTick,
  lengthSeconds,
  validateProject,
  ticks,
  type Source,
  type NativeResult,
  type Project,
  type Clip,
  type Lane,
  type AutomationPoint,
} from '../../timeline/model'
import { blockFrames } from '../../projects/files'
import { ChunkedPCMStore, loadTrack } from '../../projects/pcm'
import { requireOutputSize } from '../../projects/budget'
import { RenderGraphV3 } from '../../jobs/renderGraph'
import type { Progress } from '../store'
export type Parts = Record<string, NativeResult>
const stereo = (n: number) => [new Float32Array(n), new Float32Array(n)]
function curve(points: AutomationPoint[] | undefined, base: number, rate: number) {
  if (!points?.length) return () => base
  let i = 0
  return (frame: number) => {
    const at = (frame * ticks) / rate
    while (i + 1 < points.length && points[i + 1].at <= at) i++
    const l = points[i],
      r = points[i + 1]
    return !r || at <= l.at
      ? l.value
      : l.value + ((r.value - l.value) * (at - l.at)) / (r.at - l.at)
  }
}
async function openClip(
  g: RenderGraphV3,
  clip: Clip,
  source: Source,
  part: NativeResult | undefined,
  notify: (v: number) => void,
): Promise<ClipInput> {
  const native = clip.voice ? part : undefined
  if (clip.voice && !native) throw Error('MISSING RENDER')
  const s = native?.vocal ?? source,
    back = clip.includeBacking ? native?.backing : undefined
  if (back && (back.rate !== s.rate || back.length !== s.length)) throw Error('BACKING LENGTH')
  const from = native ? 0 : clip.from
  const src = await g.source(s),
    music = back ? await g.source(back) : undefined
  const wet = native && clip.mode === 'voice' ? (clip.wet ?? 1) : 1
  const dry = wet < 1 ? await g.source(source) : undefined
  const original: ClipInput | undefined = dry
    ? {
        rate: source.rate,
        channels: source.channels,
        length: clip.until - clip.from,
        read: (a, b) => dry.read(a + clip.from, b + clip.from),
      }
    : undefined
  let input: ClipInput = {
    rate: s.rate,
    length: native ? s.length : clip.until - clip.from,
    channels: back?.channels ?? original?.channels ?? s.channels,
    async read(a, b) {
      const vocal = await src.read(a + from, b + from)
      if (original) {
        const channels = await renderRange(original, a, b, s.rate)
        for (let i = 0; i < channels.length; i++) {
          const voiced = vocal.channels[i] ?? vocal.channels[0],
            raw = channels[i]
          for (let k = 0; k < raw.length; k++) raw[k] = wet * voiced[k] + (1 - wet) * raw[k]
        }
        return { rate: s.rate, channels }
      }
      if (!music) return vocal
      const band = await music.read(a, b),
        gain = amp(clip.backingDb)
      for (const ch of band.channels)
        for (let i = 0; i < ch.length; i++) ch[i] = ch[i] * gain + vocal.channels[0][i]
      return band
    },
  }
  const parents = [s.id, ...(back ? [back.id] : []), ...(original ? [source.id] : [])]
  if (!native && clip.tuneDry) {
    const contour = pitchPlan(clip, s),
      pitch = clip.controls.pitch ?? 0
    if (pitch || contour?.length) {
      const raw = input
      const node = await g.node(
        'pitch',
        [s.id],
        { from, pitch, curve: contour ? Array.from(contour) : null },
        async () => {
          const units = Array.from(
            { length: raw.channels },
            () =>
              new SpectralMapper(raw.rate, {
                pitch,
                curve: contour,
                rms: 1,
                protect: 0,
                strength: 0,
              }),
          )
          async function* pages() {
            for (let pos = 0; pos < raw.length; pos += blockFrames) {
              const n = Math.min(blockFrames, raw.length - pos)
              const block = await raw.read(pos, Math.min(raw.length, pos + n + 2048))
              yield units.map((u, i) => u.process(block.channels[i], n))
            }
          }
          return {
            source: await ChunkedPCMStore.write(
              { rate: raw.rate, length: raw.length, channels: raw.channels },
              clip.name,
              'vocal',
              pages(),
              (f) => notify(f * (clip.speed === 1 ? 1 : 0.7)),
            ),
          }
        },
        raw.rate,
        raw.length,
      )
      const tuned = await g.source(node.source)
      input = { ...raw, read: (a, b) => tuned.read(a, b) }
      parents.push(node.source.id)
    }
  }
  if (clip.speed === 1) return input
  const node = await g.node(
    'stretch',
    parents,
    [from, input.length, clip.speed, clip.backingDb, wet, original ? clip.from : 0],
    async () => ({ source: await stretchInput(input, clip.speed, clip.name, notify) }),
    s.rate,
    Math.max(1, Math.round(input.length / clip.speed)),
  )
  const r = await g.source(node.source)
  return {
    rate: s.rate,
    channels: node.source.channels,
    length: node.source.length,
    read: (a, b) => r.read(a, b),
  }
}
// The bandlimited sinc phase refers to the full clip. A 24-tap radius on
// either side (wider for downsampling) is fetched across each page boundary.
async function renderRange(src: ClipInput, a: number, b: number, rate: number) {
  const radius = src.rate === rate ? 0 : Math.ceil(24 / Math.min(1, rate / src.rate))
  const lo = Math.max(0, Math.floor((a * src.rate) / rate) - radius)
  const hi = Math.min(src.length, Math.ceil((b * src.rate) / rate) + radius)
  if (lo >= hi) return Array.from({ length: src.channels }, () => new Float32Array(b - a))
  const block = await src.read(lo, hi)
  return block.channels.map((x) =>
    src.rate === rate && x.length === b - a ? x : resample(x, src.rate, rate, b - a, a, lo),
  )
}
async function renderLane(
  p: Project,
  lane: Lane,
  results: Parts,
  g: RenderGraphV3,
  advance: (f: number, hit?: boolean) => void,
) {
  const { frames: length, rate } = g
  const info = lane.clips.map((clip) => {
    const origin = p.sources.find((s) => s.id === clip.source)!
    const from = Math.round(seconds(clip.at) * rate)
    const until = Math.min(length, Math.round(seconds(clip.at + durationTick(p, clip)) * rate))
    const part = clip.voice ? results[clip.id] : undefined
    return { clip, origin, from, until, part, input: undefined as ClipInput | undefined }
  })
  const group = p.groups.find((v) => v.id === lane.group)?.gain ?? 0
  const parents = info.flatMap(({ origin, part, clip }) =>
    part
      ? [
          part.vocal.id,
          ...(part.backing && clip.includeBacking ? [part.backing.id] : []),
          ...(clip.mode === 'voice' && (clip.wet ?? 1) < 1 ? [origin.id] : []),
        ]
      : [origin.id],
  )
  const spec = {
    clips: info.map(({ clip, from, until, part }) => [
      from,
      until,
      part ? 0 : clip.from,
      part ? part.vocal.length : clip.until,
      clip.speed,
      clip.gain,
      clip.fadeIn,
      clip.fadeOut,
      clip.includeBacking,
      clip.backingDb,
      part && clip.mode === 'voice' ? [clip.wet ?? 1, clip.from] : null,
      !part && clip.tuneDry
        ? [clip.controls.pitch, clip.curve, clip.vibrato, clip.vibratoRate, clip.phrases]
        : null,
      clip.phrases?.some((v) => v.gain) ? [clip.from, clip.until, clip.phrases] : null,
    ]),
    fx: lane.fx,
    pan: lane.pan,
    gain: lane.gain,
    group,
    automation: lane.automation,
  }
  const node = await g.node('bus', parents, spec, async () => {
    const fx = effectProcessor(rate, lane.fx),
      gain = curve(lane.automation?.gain, lane.gain, rate),
      pan = curve(lane.automation?.pan, lane.pan, rate)
    const fixed = !(lane.automation?.gain.length || lane.automation?.pan.length)
    async function* pages() {
      for (let pos = 0; pos < length; pos += blockFrames) {
        const n = Math.min(blockFrames, length - pos),
          bus = stereo(n)
        for (const row of info) {
          const { clip, from, until, origin, part } = row
          if (from >= pos + n || until <= pos || until <= from) continue
          const a = Math.max(0, pos - from),
            b = Math.min(until - from, pos + n - from)
          const src = (row.input ??= await openClip(g, clip, origin, part, (f) =>
            advance((pos + f * n * 0.8) / length),
          ))
          const ch = await renderRange(src, a, b, rate)
          const fadeIn = (clip.fadeIn * rate) / 1000,
            fadeOut = (clip.fadeOut * rate) / 1000,
            cg = amp(clip.gain)
          const end = until - from - 1
          const gains = clip.phrases?.some((v) => v.gain) ? clip.phrases : undefined
          const sourceStep = (origin.rate * clip.speed) / rate
          for (let i = a; i < b; i++) {
            const volume =
              cg *
              (gains ? amp(expression(gains, clip.from + i * sourceStep, origin.rate)) : 1) *
              (fadeIn && i < fadeIn ? cosine(i / fadeIn) : 1) *
              (fadeOut && end - i < fadeOut ? cosine((end - i) / fadeOut) : 1)
            const k = from + i - pos
            bus[0][k] += ch[0][i - a] * volume
            bus[1][k] += (ch[1] ?? ch[0])[i - a] * volume
          }
          if (pos + n >= until) row.input = undefined
        }
        fx(bus)
        if (fixed) {
          for (let c = 0; c < 2; c++) {
            const v =
              amp(lane.gain + group) *
              Math.cos((Math.max(0, lane.pan * (c === 0 ? 1 : -1)) * Math.PI) / 2)
            for (let i = 0; i < n; i++) bus[c][i] *= v
          }
        } else {
          for (let i = 0; i < n; i++) {
            const v = amp(gain(pos + i) + group),
              x = pan(pos + i)
            bus[0][i] *= v * Math.cos((Math.max(0, x) * Math.PI) / 2)
            bus[1][i] *= v * Math.cos((Math.max(0, -x) * Math.PI) / 2)
          }
        }
        yield bus
      }
    }
    return {
      source: await ChunkedPCMStore.write(
        { rate, channels: 2, length },
        lane.name,
        'vocal',
        pages(),
        advance,
      ),
    }
  })
  advance(
    1,
    g.audit.some((r) => r.stage === 'bus' && r.hit && r.parents === parents),
  )
  return { ...node.source, name: lane.name }
}
async function* sumBlocks(g: RenderGraphV3, sources: Source[], gain?: number[]) {
  for (let pos = 0; pos < g.frames; pos += blockFrames) {
    const bound = Math.min(g.frames, pos + blockFrames)
    const sum = stereo(bound - pos)
    for (const [i, s] of sources.entries()) {
      if (gain && !gain[i]) continue
      const input = await (await g.source(s)).read(pos, bound),
        v = gain?.[i] ?? 1
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < sum[k].length; j++) sum[k][j] += input.channels[k][j] * v
    }
    yield sum
  }
}
async function sendBus(p: Project, g: RenderGraphV3, stems: Source[], sends: number[]) {
  const { rate, frames: length } = g
  const node = await g.node(
    'send',
    stems.map((s) => s.id),
    sends,
    async () => {
      const fx = effectProcessor(rate, { ...p.master.fx, on: ['reverb'], reverb: 1, bypass: false })
      async function* blocks() {
        for await (const signal of sumBlocks(g, stems, sends)) {
          const dry = signal.map((x) => x.slice())
          fx(signal)
          for (let k = 0; k < 2; k++)
            for (let i = 0; i < signal[k].length; i++) signal[k][i] -= dry[k][i]
          yield signal
        }
      }
      return {
        source: await ChunkedPCMStore.write(
          { rate, channels: 2, length },
          'Room return',
          'backing',
          blocks(),
        ),
      }
    },
  )
  return node.source
}

async function finalize(p: Project, g: RenderGraphV3, stems: Source[], on: Progress) {
  const { rate, frames: length } = g,
    name = p.title + ' · Master',
    m = p.master,
    format = { rate, length, channels: 2 }
  const sum = await g.node(
    'premaster',
    stems.map((x) => x.id),
    m.fx,
    async () => {
      const fx = effectProcessor(rate, m.fx),
        meter = new StreamMeter(rate, length)
      async function* blocks() {
        for await (const ch of sumBlocks(g, stems)) {
          fx(ch)
          meter.push(ch)
          yield ch
        }
      }
      const source = await ChunkedPCMStore.write(format, name, 'mix', blocks(), (f) =>
        on('arrange', 0.7 + f * 0.25, 'Bus'),
      )
      return { source, meter: meter.read() }
    },
  )
  const gain =
    m.normalize && sum.meter.lufs > -70 ? amp(clamp(m.target - sum.meter.lufs, -24, 18)) : 1
  const cap = amp(m.ceiling ?? -1.005),
    limited = m.limit && amp(sum.meter.truePeak) * gain > cap
  const final = await g.node('master', [sum.source.id], [gain, limited, cap], async () => {
    if (gain === 1 && !limited) return sum
    const src = await g.source(sum.source),
      out = new StreamMeter(rate, length)
    const look = Math.round(rate * 0.005),
      release = 1 - Math.exp(-1 / (rate * 0.08))
    let state = 1
    async function* blocks() {
      for (let pos = 0; pos < length; pos += blockFrames) {
        const end = Math.min(pos + blockFrames, length)
        if (!limited) {
          const { channels } = await src.read(pos, end)
          for (const x of channels) for (let i = 0; i < x.length; i++) x[i] *= gain
          out.push(channels)
          yield channels
          continue
        }
        const left = Math.max(0, pos - 15),
          right = Math.min(end + look + 16, length)
        const block = await src.read(left, right)
        const env = peaks(block.channels)
        const ch = block.channels.map((x) => x.subarray(pos - left, end - left))
        // Bounded linear lookahead on the stereo-linked gain requirement, with
        // the release state carried forward across pages. No gain discontinuity.
        let need = 1
        for (let i = Math.min(right, end + look) - left - 1; i >= pos - left; i--) {
          need = Math.min(1, need + 1 / look, cap / Math.max(cap, env[i] * gain))
          env[i] = need
        }
        for (let i = 0; i < ch[0].length; i++) {
          state = Math.min(env[i + pos - left], state + (1 - state) * release)
          ch[0][i] *= gain * state
          ch[1][i] *= gain * state
        }
        out.push(ch)
        yield ch
      }
    }
    const main = await ChunkedPCMStore.write(format, name, 'mix', blocks(), (f) =>
      on('mix', f * 0.85, 'Master'),
    )
    const meter = out.read()
    if (m.limit && amp(meter.truePeak) > cap) {
      const correction = (cap / amp(meter.truePeak)) * 0.999999
      const reader = await g.source(main)
      async function* corrected() {
        for await (const { channels } of reader.blocks()) {
          for (const x of channels) for (let i = 0; i < x.length; i++) x[i] *= correction
          yield channels
        }
      }
      const source = await ChunkedPCMStore.write(format, name, 'mix', corrected(), (f) =>
        on('mix', 0.85 + 0.15 * f, 'Ceiling'),
      )
      return { source, meter: out.read(correction, 0) }
    }
    return { source: main, meter }
  })
  return { master: { ...final.source, name }, meter: final.meter }
}
export async function renderTimeline(p: Project, results: Parts, on: Progress) {
  validateProject(p)
  const lanes = audible(p)
  if (!lanes.length) throw Error('NO AUDIBLE TRACK')
  const rates = lanes.flatMap((l) =>
    l.clips.map((c) =>
      c.voice ? results[c.id]?.vocal.rate : p.sources.find((s) => s.id === c.source)!.rate,
    ),
  )
  if (rates.some((r) => !r)) throw Error('MISSING RENDER')
  const rate = p.master.rate || Math.max(...rates),
    length = Math.round(lengthSeconds(p) * rate)
  requireOutputSize(length)
  const g = new RenderGraphV3(rate, length),
    stems: Source[] = []
  const sends = lanes.map((t) => t.send)
  for (const [i, lane] of lanes.entries()) {
    const track = await renderLane(p, lane, results, g, (f, hit) =>
      on('arrange', (0.65 * (i + f)) / lanes.length, (hit ? 'cache · ' : '') + lane.name),
    )
    stems.push(track)
  }
  if (sends.some(Boolean)) stems.push(await sendBus(p, g, stems, sends))
  on('arrange', 0.7, 'Bus')
  const out = await finalize(p, g, stems, on)
  on('mix', 1)
  return { ...out, stems, graph: g.audit }
}
// Arrangement monitoring uses the same bus and master DSP as export. It is
// explicitly dry where a conversion has not been produced.
export async function monitorSource(raw: Project, on: Progress) {
  const p = structuredClone(raw)
  for (const lane of p.tracks) for (const c of lane.clips) c.voice = ''
  return (await renderTimeline(p, {}, on)).master
}
export async function monitorArrangement(raw: Project, on: Progress) {
  return loadTrack(await monitorSource(raw, on))
}
