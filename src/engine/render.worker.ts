import { memo, fingerprint } from './runtime/intermediates'
import { master, resample, type Track } from './dsp'
import { prepareApproved, importModels } from './store'
import { mp3, speak, wav } from './audio'
const progress = (stage: string, fraction: number, detail = '', loaded?: number, total?: number) =>
  self.postMessage({ stage, fraction, detail, loaded, total })
self.onmessage = async ({ data: j }) => {
  try {
    let result
    if (j.kind === 'studio')
      result = await (await import('../workers/execute')).execute(j, progress)
    else if (j.kind === 'import')
      result = await importModels(j.files, j.target, j.rate, j.encoder, j.asNew, j.rightsConfirmed)
    else if (j.kind === 'inspect') result = (await import('./analysis/doctor')).inspect(j.input)
    else if (j.kind === 'warm')
      result = await prepareApproved(j.access, j.allowedModelDownloads ?? [], progress)
    else if (j.kind === 'tts')
      result = await speak(j.root, j.text, j.language, j.voice, j.style, j.speed)
    else if (j.kind === 'flac') result = (await import('./mix/flac')).flac(j.track, progress)
    else if (j.kind === 'codec-rate') {
      const t: Track = j.input
      result = { rate: j.rate, channels: t.channels.map((c) => resample(c, t.rate, j.rate)) }
    } else if (j.kind === 'wav') result = wav(j.track, j.bits)
    else if (j.kind === 'mp3') result = await mp3(j.track)
    else if (j.kind === 'mix') {
      const { vocal, back, reference, gains, rate, match } = j
      const digests = []
      for (const channel of [vocal, ...back, ...(match && back.length ? reference : [])])
        digests.push(await fingerprint(channel))
      const channels = await memo(
        'mix-f32',
        [rate, gains, match, back.length, digests],
        async () => {
          const raw = (back.length ? back : [null]).map((channel: Float32Array | null) =>
            vocal.map((x: number, i: number) => x * gains[0] + (channel?.[i] ?? 0) * gains[1]),
          )
          return master(raw, rate, match && back.length ? reference : undefined)
        },
        () => progress('resume', 0, 'Mix'),
      )
      result = { rate, channels }
    } else result = await (await import('./infer')).infer(j, progress)
    // No returned buffer is used by the worker after completion.
    const transfer = new Set<ArrayBuffer>()
    function collect(v: unknown) {
      if (v instanceof Float32Array && v.buffer instanceof ArrayBuffer) transfer.add(v.buffer)
      else if (v instanceof Map) for (const value of v.values()) collect(value)
      else if (v && typeof v === 'object' && !(v instanceof Blob)) Object.values(v).forEach(collect)
    }
    collect(result)
    self.postMessage({ result }, { transfer: [...transfer] })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
