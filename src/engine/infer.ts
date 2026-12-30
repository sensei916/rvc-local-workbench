import { memo, backend, fingerprint } from './runtime/intermediates'
import { DeviceGuard, type ComputeDevice } from './runtime/device'
import { SessionPool } from './runtime/session-pool'
import { signalHash } from '../projects/store'
import { contextModel } from './assets/relative-attention'
import { publisherVoiceModels } from './assets/publisher-voice-models'
import { unpack } from './packed'
import { parameters, inspect, advice, type Scene } from './analysis/doctor'
import * as ort from 'onnxruntime-web'
import type { Access } from './assets/authorization'
import { join, overlap, context, windows } from './windows'
import { check, finish, repair, limit, master, mono, resample, type PCM, type Track } from './dsp'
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
  prepareApproved,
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
    for (const t of new Set([...Object.values(feeds), ...Object.values(result)])) t.dispose()
  }
}
let configured: Promise<void> | undefined
let root = ''
const memory = (globalThis.navigator as Navigator & { deviceMemory?: number })?.deviceMemory ?? 4
const retained = new SessionPool<Net>(
  memory < 4 ? 0 : 2,
  (memory < 4 ? 0 : memory < 8 ? 240 : 384) * 1024 * 1024,
)
const devices = new DeviceGuard()
const runtimes = new WeakMap<Net, string>()
const threads = globalThis.crossOriginIsolated ? Math.min(navigator.hardwareConcurrency || 1, 4) : 1
async function configure() {
  ort.env.wasm.wasmPaths = root
  ort.env.wasm.numThreads = threads
  ort.env.wasm.wasmBinary = await unpack(root, 'wasm')
}
async function session<T>(
  key: string,
  gpu: boolean,
  report: Progress,
  work: (s: Net) => Promise<T>,
  access: Access,
) {
  const hash = access.hashes[key]
  if (!hash) throw Error('UNAUTHORIZED · ' + key)
  await (configured ??= configure().catch((error) => {
    // A failed cold runtime download must not poison this worker forever.
    configured = undefined
    throw error
  }))
  if (gpu && devices.lost) report('backend', 0, 'WebGPU → WASM · DEVICE LOST')
  for (const provider of gpu && !devices.lost ? ['webgpu', 'wasm'] : ['wasm']) {
    const name = provider === 'webgpu' ? 'WebGPU' : 'WASM SIMD × ' + threads
    const keyId = [key, hash, provider, threads].join(':')
    try {
      return await retained.use(
        keyId,
        access.sizes?.[key] ?? 180 * 1024 * 1024,
        async () => {
          const original = await local(key, access)
          const bytes = await contextModel(key, original)
          return ort.InferenceSession.create(bytes, {
            executionProviders: [provider],
            graphOptimizationLevel: 'all',
          })
        },
        async (net) => {
          runtimes.set(net, provider === 'webgpu' ? 'WebGPU/f32' : backend(threads))
          if (provider === 'webgpu') {
            const device = (await ort.env.webgpu.device) as ComputeDevice | undefined
            return devices.checked(device, () => {
              report('backend', 0, name)
              return work(net)
            })
          }
          report('backend', 0, name)
          return await work(net)
        },
      )
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e
      if (provider === 'webgpu') {
        devices.note(e)
        if (devices.lost) await retained.clear()
        report('backend', 0, 'WebGPU → WASM · ' + key + ' · ' + String(e).slice(0, 90))
      } else {
        const detail = String(e).slice(0, 185)
        if (Object.hasOwn(publisherVoiceModels, key))
          throw Error('PUBLISHER RVC INFERENCE · ' + key + ' · ' + detail)
        throw Error(key + ' · ' + detail)
      }
    }
  }
  throw Error(key)
}
function part(x: PCM, start: number, n: number) {
  const a = new Float32Array(n)
  a.set(x.subarray(Math.max(0, start), Math.min(x.length, start + n)), Math.max(0, -start))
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
      [s.inputNames[0]]: float(z, raw ? [1, a.length] : [1, 128, z.length / 128]),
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
  let shape = rank?.isTensor && rank.shape.length === 3 ? [1, 1, x.length] : [1, x.length]
  const { data, dims } = await run(s, {
    [name]: float(x, shape),
    padding_mask: new ort.Tensor('bool', new Uint8Array(x.length), [1, x.length]),
    output_layer: ints([d === 768 ? 12 : 9]),
  })
  if (dims.length !== 3 || !dims.includes(d)) throw Error('HuBERT DIM')
  return dims[2] === d ? data : data.map((_, i) => data[(i % d) * dims[2] + Math.floor(i / d)])
}
// Absolute offsets keep the random field and excitation continuous across windows.
function uniform(i: number, salt: number) {
  let n = Math.imul(i ^ salt, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (((n ^ (n >>> 16)) >>> 0) + 0.5) / 4294967296
}
function gaussian(i: number, salt: number) {
  return (
    Math.sqrt(-2 * Math.log(uniform(i, salt))) * Math.cos(2 * Math.PI * uniform(i, salt + 90433))
  )
}
function feeds(
  phone: PCM,
  d: number,
  start: number,
  hz: PCM,
  phase: Float64Array,
  v: Voice,
  names: readonly string[],
): Feeds {
  const n = hz.length,
    upp = v.rate / 100
  // Honor each graph's declared inputs. The excitation, when requested, still
  // uses the same absolute index, Float32 noise rounding and contiguous phase.
  const out: Feeds = { phone: float(phone, [1, n, d]) }
  if (names.includes('phone_lengths')) out.phone_lengths = ints([n])
  if (names.includes('sid')) out.sid = ints([0])
  if (names.includes('ds')) out.ds = ints([0])
  if (names.includes('pitch')) {
    const min = Math.log1p(50 / 700),
      span = Math.log1p(1100 / 700) - min
    const pitch = hz.map((f) =>
      Math.max(1, Math.min(255, Math.round(1 + (254 * (Math.log1p(f / 700) - min)) / span))),
    )
    out.pitch = ints(pitch, [1, n])
  }
  if (names.includes('nsff0') || names.includes('pitchf')) {
    const f0 = float(hz, [1, n])
    if (names.includes('nsff0')) out.nsff0 = f0
    if (names.includes('pitchf')) out.pitchf = f0
  }
  if (names.includes('rnd')) {
    const rnd = new Float32Array(n * 192)
    for (let k = 0; k < 192; k++)
      for (let i = 0; i < n; i++) rnd[k * n + i] = gaussian(i + start, 1009 + k) * v.noise
    out.rnd = float(rnd, [1, 192, n])
  }
  if (names.includes('source_noise') || names.includes('source_excitation')) {
    const noise = new Float32Array(n * upp),
      shape = [1, noise.length, 1]
    for (let i = 0; i < noise.length; i++) noise[i] = gaussian(start * upp + i, 74417)
    if (names.includes('source_noise')) out.source_noise = float(noise, shape)
    if (names.includes('source_excitation')) {
      const excitation = out.source_noise ? new Float32Array(noise.length) : noise
      for (let frame = 0; frame < n; frame++) {
        const base = phase[start + frame] ?? 0,
          f = hz[frame]
        for (let k = 0; k < upp; k++) {
          const i = frame * upp + k,
            z = noise[i]
          const cycles = base + (f * (k + 1)) / v.rate
          excitation[i] = f ? 0.1 * Math.sin(2 * Math.PI * (cycles % 1)) + 0.003 * z : z / 30
        }
      }
      out.source_excitation = float(excitation, shape)
    }
  }
  return out
}
async function voice(
  x: PCM,
  source: PCM,
  hz: PCM,
  v: Voice,
  o: Controls,
  gpu: boolean,
  report: Progress,
  access: Access,
  automation: { steps?: Float32Array; offset: number },
  cache?: Map<number, PCM>,
) {
  const book = codebook(await local(bookKey(v), access)),
    d = book.d
  const ctrl = adapt(hz, o),
    phase = new Float64Array(hz.length + 1)
  if (automation.steps?.length) {
    const steps = automation.steps
    if (!steps.every((s) => Number.isFinite(s) && Math.abs(s) <= 14)) throw Error('PITCH CURVE')
    for (let i = 0; i < hz.length; i++) {
      const delta = steps[Math.max(0, Math.min(steps.length - 1, i - automation.offset))]
      if (ctrl.f0[i] && delta)
        ctrl.f0[i] = Math.min(1600, Math.max(30, ctrl.f0[i] * 2 ** (delta / 12)))
    }
  }
  for (let i = 0; i < hz.length; i++) phase[i + 1] = (phase[i] + ctrl.f0[i] / 100) % 1
  const upp = v.rate / 100

  if (d !== (v.encoder === 'hubert-v1.onnx' ? 256 : 768)) throw Error('PPRI DIM')
  const extract = async (net: Net, start: number, n: number) => {
    const input = part(x, start * 160, n * 160 + 320)
    report('features', 0, v.encoder)
    const make = () => content(net, input, d)
    if (gpu) return make()
    return memo(
      'hubert',
      [runtimes.get(net), 16000, await fingerprint(input), v.encoder, access.hashes[v.encoder], d],
      make,
      () => report('resume', 0, 'HuBERT · ' + start),
    )
  }
  if (cache && !cache.size) {
    await session(
      v.encoder,
      gpu,
      report,
      async (net) => {
        for (const { pos, start, n } of windows(hz.length))
          cache.set(pos, await extract(net, start, n))
      },
      access,
    )
  }
  const synth = (hubert?: Net) =>
    session(
      modelKey(v),
      gpu,
      report,
      async (rvc) => {
        if (!v.id.startsWith('local-') && !rvc.inputNames.includes('source_excitation'))
          throw Error('explicit-source-v1')
        const y = new Float32Array(source.length)
        for (const { pos, count, start, n } of windows(hz.length)) {
          const features = cache?.get(pos) ?? (await extract(hubert!, start, n))
          if (features.length / d < Math.floor(n / 2) - 1) throw Error('HuBERT LENGTH')
          const retrieve = async () => {
            const retrieved = new Float32Array(n * d)
            for (let i = 0; i < n; i += 2) {
              const offset = Math.min(features.length - d, (i / 2) * d),
                query = features.subarray(offset, offset + d)
              const nearest = safeNeighbor(query, book)
              for (let j = i; j < Math.min(i + 2, n); j++) {
                const id = Math.max(0, Math.min(hz.length - 1, start + j))
                const mix =
                  ctrl.index[id] * (hz[id] || ctrl.protect[id] >= 0.5 ? 1 : ctrl.protect[id])
                for (let k = 0; k < d; k++)
                  retrieved[j * d + k] = query[k] + mix * (nearest[k] - query[k])
              }
            }
            return retrieved
          }
          const phone = gpu
            ? await retrieve()
            : await memo(
                'retrieval',
                [
                  access.hashes[bookKey(v)],
                  access.hashes[v.encoder],
                  d,
                  n,
                  start,
                  await fingerprint(features),
                  await fingerprint(part(ctrl.index, start, n)),
                  await fingerprint(part(ctrl.protect, start, n)),
                  await fingerprint(part(hz, start, n)),
                ],
                retrieve,
                () => report('resume', 0, 'PPRI · ' + start),
              )
          // Phone content includes PPRI retrieval and protection. Excitation uses
          // absolute start and accumulated phase, not just the local pitch curve.
          const f0 = part(ctrl.f0, start, n)
          const make = async () =>
            (await run(rvc, feeds(phone, d, start, f0, phase, v, rvc.inputNames))).data
          const data = gpu
            ? await make()
            : await memo(
                'window',
                [
                  runtimes.get(rvc),
                  v.id,
                  v.hash,
                  access.hashes[bookKey(v)],
                  access.hashes[v.encoder],
                  access.hashes[rm],
                  n,
                  d,
                  start,
                  v.rate,
                  v.noise,
                  await fingerprint(phone),
                  await fingerprint(f0),
                  await fingerprint(
                    phase.subarray(Math.max(0, start), Math.min(phase.length, start + n)),
                  ),
                ],
                make,
                () => report('resume', 0, 'RVC · ' + start),
              )
          if (data.length !== n * upp) throw Error('RVC LENGTH · ' + data.length + ' / ' + n * upp)
          join(y, data.subarray(context * upp, (context + count) * upp), pos * upp, overlap * upp)
          report('rvc', (pos + count) / hz.length, v.en)
          if (pos + count >= hz.length) break
        }
        if (!y.some((v) => v)) throw Error('SILENT')
        return finish(source, y, v.rate, o.rmsMixRate)
      },
      access,
    )
  return cache ? synth() : session(v.encoder, gpu, report, synth, access)
}
export type Job = {
  access: Access
  pitchSteps?: Float32Array
  pitchOffset?: number
  root: string
  input: Track
  mode: number
  voices: Voice[]
  controls: Controls
  mirror: string | string[]
  pins?: Record<string, string>
  allowedModelDownloads?: string[]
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
  const { input, mode, voices, controls, gpu, access } = j
  if (!access) throw Error('RIGHTS REQUIRED')
  let provider = '',
    fallback = false
  const notify = report
  report = (stage, f, detail, ...rest) => {
    if (stage === 'backend' && detail) {
      if (detail.includes('→') || (gpu && detail.startsWith('WASM'))) fallback = true
      provider = fallback ? 'WASM fallback / mixed' : detail
    }
    notify(stage, f, detail, ...rest)
  }
  root = j.root
  await prepareApproved(access, j.allowedModelDownloads ?? [], report)
  const duration = input.channels[0].length / input.rate
  const originalId = await signalHash(input)
  const ep = backend(threads)
  const cached = (name: string) => {
    report('resume', 0, name)
    if (!provider) provider = 'WASM SIMD × ' + threads
  }
  let vocal = mono(input),
    native = input.rate,
    back: PCM[] = []
  if (mode) {
    const make = async () => {
      const music = input.channels.map((x) => resample(x, input.rate, 44100))
      const stems = await session(
        kim,
        gpu,
        report,
        (s) =>
          separate(
            music,
            async (a, d) => (await run(s, { [s.inputNames[0]]: float(a, d) })).data,
            (p) => report('uvr', p),
          ),
        access,
      )
      return [mono({ rate: 44100, channels: stems.voices }), ...stems.back]
    }
    const buffers = gpu
      ? await make()
      : await memo('separation', [originalId, ep, access.hashes[kim], 44100], make, () => {
          cached('MDX')
          report('uvr', 1)
        })
    vocal = buffers[0]
    back = buffers.slice(1)
    native = 44100
  }
  const vocalId = await fingerprint(vocal)
  const filtered = () =>
    Promise.resolve(
      resample(limit([repair(vocal)], native)[0], native, 16000, Math.round(duration * 16000)),
    )
  const x = await memo(
    'vocal16',
    [vocalId, native, input.rate, input.channels[0].length, 'preprocess-f32'],
    filtered,
  )
  report('pitch', 0)
  const pitchKey = [ep, access.hashes[rm], 16000, await fingerprint(x)]
  const calcPitch = () => session(rm, gpu, report, (s) => pitch(s, x, report), access)
  const hz = gpu
    ? await calcPitch()
    : await memo('f0', pitchKey, calcPitch, () => {
        cached('RMVPE')
        report('pitch', 1)
      })
  if (j.doctor) {
    const info = inspect(input),
      rec = parameters(hz, voices[0], !!mode || info.isSong, j.scene, j.overrides)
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
    if (buffered && !batches.has(v.encoder)) batches.set(v.encoder, new Map())
    const opts = j.automatic ? parameters(hz, v, !!mode, j.scene, j.overrides).controls : controls
    settings.set(v.id, opts)
    const make = async () => {
      const src = resample(vocal, native, v.rate, Math.round(duration * v.rate))
      const y = await voice(
        x,
        src,
        hz,
        v,
        opts,
        gpu,
        report,
        access,
        { steps: j.pitchSteps, offset: j.pitchOffset ?? 0 },
        batches.get(v.encoder),
      )
      report('master', 0, v.en)
      return master([y], v.rate, [src])[0]
    }
    const mastered = gpu
      ? await make()
      : await memo(
          'vocal-result',
          [
            originalId,
            vocalId,
            pitchKey,
            await fingerprint(hz),
            mode,
            opts,
            v.id,
            v.rate,
            v.encoder,
            v.noise,
            access.hashes[modelKey(v)],
            access.hashes[bookKey(v)],
            access.hashes[v.encoder],
            access.hashes[kim],
            j.pitchSteps ? (j.pitchOffset ?? 0) : 0,
            j.pitchSteps ? await fingerprint(j.pitchSteps) : null,
          ],
          make,
          () => {
            cached('Native RVC')
            report('rvc', 1, v.en)
          },
        )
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
      input.rate === r ? x : resample(x, input.rate, r, Math.round(r * duration)),
    ),
  })
  const stems = new Map<number, ReturnType<typeof stemsAt>>()
  for (const r of new Set(j.audition ? voices.map((v) => v.rate) : [rate])) stems.set(r, stemsAt(r))
  return { tracks, settings, ...stems.get(rate)!, stems, provider }
}
