import { unpack } from './packed'
import { parameters, inspect, advice, type Scene } from './analysis/doctor'
import * as ort from 'onnxruntime-web'
import { join, overlap, context, windows } from './windows'
import {
  check,
  finish,
  repair,
  limit,
  master,
  mono,
  resample,
  type PCM,
  type Track,
} from './dsp'
import {
  octaves,
  mel,
  decodePitch,
  codebook,
  safeNeighbor,
  adapt,
  suggest,
  type Controls,
} from './pitch'
import { separate } from './mdx'
import {
  prepare,
  modelKey,
  bookKey,
  local,
  kim,
  rm,
  type Voice,
  type Progress,
} from './store'

type Net = ort.InferenceSession
type Feeds = Record<string, ort.Tensor>
const float = (x: PCM, d: number[]) => new ort.Tensor('float32', x, d)
const ints = (x: ArrayLike<number>, dims = [x.length]) =>
  new ort.Tensor(
    'int64',
    BigInt64Array.from(x, (k) => BigInt(k)),
    dims,
  )
async function run(s: Net, feeds: Feeds) {
  let result: Feeds = {}
  try {
    const selected: Feeds = {}
    for (const name of s.inputNames) {
      if (!feeds[name]) throw Error('INPUT · ' + name)
      selected[name] = feeds[name]
    }
    result = await s.run(selected)
    const t = result[s.outputNames[0]]
    if (t.type !== 'float32') throw Error('FLOAT32')
    return { data: check(((await t.getData()) as PCM).slice()), dims: t.dims }
  } finally {
    for (const t of new Set([
      ...Object.values(feeds),
      ...Object.values(result),
    ]))
      t.dispose()
  }
}
async function session<T>(
  key: string,
  gpu: boolean,
  report: Progress,
  work: (s: Net) => Promise<T>,
) {
  const bytes = await local(key)
  for (const provider of gpu ? ['webgpu', 'wasm'] : ['wasm']) {
    let s: Net | undefined
    try {
      s = await ort.InferenceSession.create(new Uint8Array(bytes), {
        executionProviders: [provider],
        graphOptimizationLevel: 'all',
      })
      report(
        'backend',
        0,
        provider === 'webgpu'
          ? 'WebGPU'
          : 'WASM SIMD × ' + ort.env.wasm.numThreads,
      )
      return await work(s)
    } catch (e) {
      if (provider === 'wasm')
        throw new Error(key + ' · ' + String(e).slice(0, 185))
    } finally {
      await s?.release()
    }
  }
  throw Error(key)
}
function part(x: PCM, start: number, n: number) {
  const a = new Float32Array(n)
  a.set(
    x.subarray(Math.max(0, start), Math.min(x.length, start + n)),
    Math.max(0, -start),
  )
  return a
}
async function pitch(s: Net, x: PCM, report: Progress) {
  const n = Math.ceil(x.length / 160),
    f0 = new Float32Array(n),
    conf = f0.slice()
  for (let i = 0; i < n; i += 1000) {
    const k = Math.min(1000, n - i),
      a = part(x, (i - 100) * 160, (k + 200) * 160),
      raw = s.inputNames[0] === 'waveform'
    const z = raw ? a : mel(a)
    const out = await run(s, {
      [s.inputNames[0]]: float(
        z,
        raw ? [1, a.length] : [1, 128, z.length / 128],
      ),
      threshold: float(Float32Array.of(0.03), [1]),
      sr: ints([16000]),
      sample_rate: ints([16000]),
    })
    const p = decodePitch(out.data, out.dims, k + 200)
    f0.set(p.f0.subarray(100, k + 100), i)
    conf.set(p.conf.subarray(100, k + 100), i)
    report('pitch', (i + k) / n)
  }
  return octaves(f0, conf)
}
async function content(s: Net, x: PCM, d: number) {
  const name = s.inputNames[0],
    rank = s.inputMetadata?.[0]
  let shape =
    rank?.isTensor && rank.shape.length === 3 ? [1, 1, x.length] : [1, x.length]
  const { data, dims } = await run(s, {
    [name]: float(x, shape),
    padding_mask: new ort.Tensor('bool', new Uint8Array(x.length), [
      1,
      x.length,
    ]),
    output_layer: ints([d === 768 ? 12 : 9]),
  })
  if (dims.length !== 3 || !dims.includes(d)) throw Error('HuBERT DIM')
  return dims[2] === d
    ? data
    : data.map((_, i) => data[(i % d) * dims[2] + Math.floor(i / d)])
}
// Absolute offsets keep the random field and excitation continuous across windows.
function uniform(i: number, salt: number) {
  let n = Math.imul(i ^ salt, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (((n ^ (n >>> 16)) >>> 0) + 0.5) / 4294967296
}
function gaussian(i: number, salt: number) {
  return (
    Math.sqrt(-2 * Math.log(uniform(i, salt))) *
    Math.cos(2 * Math.PI * uniform(i, salt + 90433))
  )
}
function feeds(
  phone: PCM,
  d: number,
  start: number,
  hz: PCM,
  phase: Float64Array,
  v: Voice,
): Feeds {
  const n = hz.length,
    upp = v.rate / 100
  const rnd = Float32Array.from(
    { length: n * 192 },
    (_, i) => gaussian((i % n) + start, 1009 + Math.floor(i / n)) * v.noise,
  )
  const noise = Float32Array.from({ length: n * upp }, (_, i) =>
    gaussian(start * upp + i, 74417),
  )
  const excitation = noise.map((z, i) => {
    const frame = Math.floor(i / upp),
      f = hz[frame],
      cycles = (phase[start + frame] ?? 0) + (f * ((i % upp) + 1)) / v.rate
    return f ? 0.1 * Math.sin(2 * Math.PI * (cycles % 1)) + 0.003 * z : z / 30
  })
  const min = Math.log1p(50 / 700),
    span = Math.log1p(1100 / 700) - min
  const pitch = hz.map((f) =>
    Math.max(
      1,
      Math.min(255, Math.round(1 + (254 * (Math.log1p(f / 700) - min)) / span)),
    ),
  )
  const f0 = float(hz, [1, n]),
    shape = [1, noise.length, 1]
  return {
    phone: float(phone, [1, n, d]),
    phone_lengths: ints([n]),
    pitch: ints(pitch, [1, n]),
    nsff0: f0,
    pitchf: f0,
    sid: ints([0]),
    ds: ints([0]),
    rnd: float(rnd, [1, 192, n]),
    source_noise: float(noise, shape),
    source_excitation: float(excitation, shape),
  }
}
async function voice(
  x: PCM,
  source: PCM,
  hz: PCM,
  v: Voice,
  o: Controls,
  gpu: boolean,
  report: Progress,
  cache?: Map<number, PCM>,
) {
  const book = codebook(await local(bookKey(v))),
    d = book.d
  const ctrl = adapt(hz, o),
    phase = new Float64Array(hz.length + 1)
  for (let i = 0; i < hz.length; i++)
    phase[i + 1] = (phase[i] + ctrl.f0[i] / 100) % 1
  const upp = v.rate / 100

  if (d !== (v.encoder === 'hubert-v1.onnx' ? 256 : 768))
    throw Error('PPRI DIM')
  const extract = (net: Net, start: number, n: number) => {
    report('features', 0, v.encoder)
    return content(net, part(x, start * 160, n * 160 + 320), d)
  }
  if (cache && !cache.size) {
    await session(v.encoder, gpu, report, async (net) => {
      for (const { pos, start, n } of windows(hz.length))
        cache.set(pos, await extract(net, start, n))
    })
  }
  const synth = (hubert?: Net) =>
    session(modelKey(v), gpu, report, async (rvc) => {
      if (
        !v.id.startsWith('local-') &&
        !rvc.inputNames.includes('source_excitation')
      )
        throw Error('explicit-source-v1')
      const y = new Float32Array(source.length)
      for (const { pos, count, start, n } of windows(hz.length)) {
        const features = cache?.get(pos) ?? (await extract(hubert!, start, n))
        if (features.length / d < Math.floor(n / 2) - 1)
          throw Error('HuBERT LENGTH')
        const phone = new Float32Array(n * d)
        for (let i = 0; i < n; i += 2) {
          const offset = Math.min(features.length - d, (i / 2) * d),
            query = features.subarray(offset, offset + d)
          const nearest = safeNeighbor(query, book)
          for (let j = i; j < Math.min(i + 2, n); j++) {
            const id = Math.max(0, Math.min(hz.length - 1, start + j))
            const mix =
              ctrl.index[id] *
              (hz[id] || ctrl.protect[id] >= 0.5 ? 1 : ctrl.protect[id])
            for (let k = 0; k < d; k++)
              phone[j * d + k] = query[k] + mix * (nearest[k] - query[k])
          }
        }
        const { data } = await run(
          rvc,
          feeds(phone, d, start, part(ctrl.f0, start, n), phase, v),
        )
        if (data.length !== n * upp)
          throw Error('RVC LENGTH · ' + data.length + ' / ' + n * upp)
        join(
          y,
          data.subarray(context * upp, (context + count) * upp),
          pos * upp,
          overlap * upp,
        )
        report('rvc', (pos + count) / hz.length, v.en)
        if (pos + count >= hz.length) break
      }
      if (!y.some((v) => v)) throw Error('SILENT')
      return finish(source, y, v.rate, o.rmsMixRate)
    })
  return cache ? synth() : session(v.encoder, gpu, report, synth)
}
export type Job = {
  root: string
  input: Track
  mode: number
  voices: Voice[]
  controls: Controls
  mirror: string | string[]
  pins?: Record<string, string>
  scene?: Scene
  overrides?: Partial<Controls>
  automatic?: boolean
  doctor?: boolean
  schedule?: 'stream' | 'buffer'
  audition?: boolean
  gpu: boolean
  auto: boolean
}
export async function infer(j: Job, report: Progress) {
  const { input, mode, voices, controls, mirror, gpu } = j
  ort.env.wasm.wasmPaths = j.root
  ort.env.wasm.wasmBinary = await unpack(j.root, 'wasm')
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated
    ? Math.min(navigator.hardwareConcurrency || 1, 4)
    : 1
  await prepare(
    [
      rm,
      ...(mode ? [kim] : []),
      ...(j.auto
        ? []
        : voices.flatMap((v) => [v.encoder, modelKey(v), bookKey(v)])),
    ],
    mirror,
    report,
    { pins: j.pins },
  )
  const duration = input.channels[0].length / input.rate
  let vocal = mono(input),
    native = input.rate,
    back: PCM[] = []
  if (mode) {
    const music = input.channels.map((x) => resample(x, input.rate, 44100))
    const stems = await session(kim, gpu, report, (s) =>
      separate(
        music,
        async (a, d) => (await run(s, { [s.inputNames[0]]: float(a, d) })).data,
        (p) => report('uvr', p),
      ),
    )
    vocal = mono({ rate: 44100, channels: stems.voices })
    native = 44100
    back = stems.back
  }
  const x = resample(
    limit([repair(vocal)], native)[0],
    native,
    16000,
    Math.round(duration * 16000),
  )
  report('pitch', 0)
  const hz = await session(rm, gpu, report, (s) => pitch(s, x, report))
  if (j.doctor) {
    const info = inspect(input),
      rec = parameters(
        hz,
        voices[0],
        !!mode || info.isSong,
        j.scene,
        j.overrides,
      )
    return {
      ...info,
      medianF0Hz: rec.source,
      recommendation: rec,
      tips: advice(info, rec.controls.pitch, rec.reliable),
    }
  }
  if (j.auto) return suggest(hz, voices[0].center, voices[0].index, !!mode)
  const rate = Math.max(...voices.map((v) => v.rate))
  const tracks = new Map<string, PCM>()
  const settings = new Map<string, Controls>()
  const batches = new Map<string, Map<number, PCM>>()
  // A bounded audition has at most four windows. Never retain a full song in this cache.
  const buffered = duration <= 12.001 && (j.audition || j.schedule === 'buffer')
  for (const v of voices) {
    report('rvc', 0, v.en)
    const src = resample(vocal, native, v.rate, Math.round(duration * v.rate))
    if (buffered && !batches.has(v.encoder)) batches.set(v.encoder, new Map())
    const opts = j.automatic
      ? parameters(hz, v, !!mode, j.scene, j.overrides).controls
      : controls
    settings.set(v.id, opts)
    const y = await voice(
      x,
      src,
      hz,
      v,
      opts,
      gpu,
      report,
      batches.get(v.encoder),
    )
    report('master', 0, v.en)
    const mastered = master([y], v.rate, [src])[0]
    tracks.set(
      v.id,
      j.audition || v.rate === rate
        ? mastered
        : resample(mastered, v.rate, rate, Math.round(rate * duration)),
    )
  }
  const stemsAt = (r: number) => ({
    rate: r,
    back: back.map((x) => resample(x, native, r, Math.round(r * duration))),
    reference: input.channels.map((x) =>
      resample(x, input.rate, r, Math.round(r * duration)),
    ),
  })
  const stems = new Map<number, ReturnType<typeof stemsAt>>()
  for (const r of new Set(j.audition ? voices.map((v) => v.rate) : [rate]))
    stems.set(r, stemsAt(r))
  return { tracks, settings, ...stems.get(rate)!, stems }
}
