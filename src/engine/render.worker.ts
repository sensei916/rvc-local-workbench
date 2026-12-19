import { master } from './dsp'
import { prepare, bases } from './store'
import { mp3, speak, wav } from './audio'
const progress = (
  stage: string,
  fraction: number,
  detail = '',
  loaded?: number,
  total?: number,
) => self.postMessage({ stage, fraction, detail, loaded, total })
self.onmessage = async ({ data: j }) => {
  try {
    let result
    if (j.kind === 'inspect')
      result = (await import('./analysis/doctor')).inspect(j.input)
    else if (j.kind === 'warm')
      result = await prepare(j.keys ?? bases, j.mirror, progress, {
        pins: j.pins,
      })
    else if (j.kind === 'tts')
      result = await speak(
        j.root,
        j.text,
        j.language,
        j.voice,
        j.style,
        j.speed,
      )
    else if (j.kind === 'wav') result = wav(j.track, j.bits)
    else if (j.kind === 'mp3') result = await mp3(j.track)
    else if (j.kind === 'mix') {
      const { vocal, back, reference, gains, rate } = j
      const raw = (back.length ? back : [null]).map(
        (channel: Float32Array | null) =>
          vocal.map(
            (x: number, i: number) =>
              x * gains[0] + (channel?.[i] ?? 0) * gains[1],
          ),
      )
      result = {
        rate,
        channels: master(
          raw,
          rate,
          j.match ? (back.length ? reference : undefined) : undefined,
        ),
      }
    } else result = await (await import('./infer')).infer(j, progress)
    // No returned buffer is used by the worker after completion.
    const transfer = new Set<ArrayBuffer>()
    function collect(v: unknown) {
      if (v instanceof Float32Array && v.buffer instanceof ArrayBuffer)
        transfer.add(v.buffer)
      else if (v instanceof Map) for (const value of v.values()) collect(value)
      else if (v && typeof v === 'object' && !(v instanceof Blob))
        Object.values(v).forEach(collect)
    }
    collect(result)
    self.postMessage({ result }, { transfer: [...transfer] })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
