import type {
  VoiceStudioAdapter,
  Request,
  Options,
  Mode,
  Settings,
} from '../contracts/engine'
import { remember } from '../engine/assets/library'
import { presets } from '../engine/analysis/doctor'
import { chorus } from '../engine/audio'
import { wav } from '../engine/audio'
import { mono } from '../engine/dsp'
import { track } from '../engine/runtime/media'
import { timeline } from '../engine/pipelines/range'

// Deliberately distinct from RVC. The demo performs windowed time-domain pitch shifts.
function color(id: string) {
  return [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 503, 0)
}
function recommendation(b: AudioBuffer, id: string, o: Options = {}) {
  const x = b.getChannelData(0),
    stride = Math.max(1, Math.floor(b.sampleRate / 12000))
  const mid = Math.floor(0.35 * x.length),
    n = Math.floor(0.045 * b.sampleRate)
  let best = 0,
    source = 0
  for (
    let lag = Math.floor(b.sampleRate / 500);
    lag < b.sampleRate / 70;
    lag += stride
  ) {
    let s = 0,
      l = 0,
      r = 0
    for (let j = mid; j < Math.min(x.length - lag, mid + n); j += stride) {
      const a = x[j],
        d = x[j + lag]
      s += a * d
      l += a * a
      r += d * d
    }
    const v = s / Math.sqrt(l * r + 1e-12)
    if (v > best + 0.002) {
      best = v
      source = b.sampleRate / lag
    }
  }
  if (best < 0.5) source = 0
  const target = 180 + (color(id) % 145),
    pitch = source
      ? Math.min(12, Math.max(-12, Math.round(12 * Math.log2(target / source))))
      : 0
  return {
    source,
    target,
    reliable: !!source,
    wide: false,
    controls: {
      pitch,
      registerPitch: 0,
      ...presets[o.scene ?? 'natural'],
      ...o.overrides,
    },
  }
}
async function effect(
  x: Float32Array,
  rate: number,
  id: string,
  o: Settings,
  signal?: AbortSignal,
) {
  const y = new Float32Array(x.length),
    h = Math.round(rate * 0.035),
    tone = color(id)
  const step =
    2 ** ((o.pitch + ((tone % 11) - 5) * 0.52 + o.registerPitch) / 12) - 1
  for (let i = 0; i < x.length; i++) {
    if (i % 131072 === 0) {
      await new Promise((r) => setTimeout(r, 0))
      signal?.throwIfAborted()
    }
    const grain = (a: number) => {
      const k = i + step * (a - h),
        j = Math.floor(k),
        frac = k - j
      return (
        ((x[j] ?? 0) * (1 - frac) + (x[j + 1] ?? 0) * frac) *
        (0.5 - 0.5 * Math.cos((Math.PI * a) / h))
      )
    }
    const u = i % (2 * h),
      v = grain(u) + grain((u + h) % (2 * h))
    y[i] =
      Math.tanh(v * (1 + o.indexRate)) *
      (0.8 + 0.1 * Math.cos((i / rate) * 2 * Math.PI * ((tone % 5) + 2)))
  }
  return y
}
export function mockEngine(io: VoiceStudioAdapter): VoiceStudioAdapter {
  async function perform(req: Request, mode: Mode) {
    const { input, modelId, signal, onProgress, previewRangeSec: range } = req
    const notify = (percent: number, zh: string, en: string) => {
      signal?.throwIfAborted()
      onProgress?.({
        percent,
        phase: 'demo',
        detail: '',
        humanMessageZh: zh,
        humanMessageEn: en,
        bytesLoaded: 0,
        bytesTotal: 0,
        etaSec: null,
      })
    }
    notify(5, '正在读取示例', 'Reading demo')
    const rate = input.sampleRate,
      [a, b] = range ?? [0, input.duration],
      source = track(input).channels.map((c) =>
        c.slice(Math.round(a * rate), Math.round(b * rate)),
      )
    const x = mono({ channels: source, rate })
    const back =
      mode === 'voice' ? [] : source.map((c) => c.map((v, i) => v - x[i]))
    const cues =
      mode === 'chorus'
        ? timeline(req.segments ?? [], a, b, input.duration)
        : [{ id: modelId, start: 0 }]
    const ids = [...new Set(cues.map((c) => c.id))],
      tracks = new Map<string, Float32Array>(),
      params: Record<string, Settings> = {}
    for (const id of ids) {
      notify(
        25 + Math.floor((45 * tracks.size) / ids.length),
        '正在模拟音高变化',
        'Applying demo effect',
      )
      const o = recommendation(input, id, req).controls
      params[id] = o
      tracks.set(id, await effect(x, rate, id, o, signal))
    }
    const stems = {
      rate,
      vocal:
        cues.length > 1
          ? await chorus(tracks, cues, rate, x.length, req.crossfadeMs)
          : tracks.get(ids[0])!,
      back,
      reference: source,
    }
    notify(80, '正在混合试听', 'Mixing demo')
    const audio = await io.renderMix(stems, {}, { signal })
    let historyId, historyError
    if (!range) {
      try {
        historyId = await remember(
          {
            modelIds: ids,
            params,
            segments: cues,
            audio: await io.exportAudio(audio, 'wav', { signal }),
            mode: 'demo-' + mode,
          },
          signal,
        )
      } catch (e) {
        signal?.throwIfAborted()
        historyError = String(e)
      }
    }
    notify(100, '试听已生成', 'Demo ready')
    return {
      stems,
      audio,
      mode,
      params,
      historyId,
      historyError,
      modelIds: ids,
      previewRangeSec: range,
    }
  }
  return {
    ...io,
    getCapabilities: () => ({ ...io.getCapabilities(), demo: true }),
    async getPreviewAudio(id, opts) {
      opts?.signal?.throwIfAborted()
      const r = 24000,
        f = 220 + (color(id) % 260)
      const x = Float32Array.from({ length: r * 3 }, (_, i) => {
        const t = i / r,
          j = t % 1
        const a = t < 1 ? 1 : t < 2 ? 1.25 : 1.5
        return (
          0.18 * Math.sin(2 * Math.PI * f * a * j) * Math.sin(Math.PI * j) ** 2
        )
      })
      return wav({ channels: [x], rate: r })
    },
    async computeAutoParameters(b, id, o) {
      return recommendation(b, id, o)
    },
    async analyzeInputAudio(b, o) {
      const rec = recommendation(b, o?.modelId ?? 'arona', o)
      return {
        ...(await io.inspectInput(b, o)),
        recommendation: rec,
        medianF0Hz: rec.source,
        tips: [],
      }
    },
    convertVoice: (r) => perform(r, 'voice'),
    convertSong: (r) => perform(r, 'song'),
    convertChorus: (r) => perform(r, 'chorus'),
    async auditionMultipleVoices(r) {
      const out = []
      for (const modelId of r.modelIds.slice(0, 3))
        out.push(
          await perform(
            {
              ...r,
              modelId,
              previewRangeSec: r.previewRangeSec ?? [
                0,
                Math.min(10, r.input.duration),
              ],
            },
            r.mode,
          ),
        )
      return out
    },
  }
}
