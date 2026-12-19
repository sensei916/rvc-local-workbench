import { master } from './dsp'
import { prepare, bases } from './store'
import { mp3, speak, wav } from './audio'
const progress = (stage: string, fraction: number, detail = '') =>
  self.postMessage({ stage, fraction, detail })
self.onmessage = async ({ data: j }) => {
  try {
    let result
    if (j.kind === 'warm')
      result = await prepare(j.keys ?? bases, j.mirror, progress)
    else if (j.kind === 'tts')
      result = await speak(
        j.root,
        j.text,
        j.language,
        j.voice,
        j.style,
        j.speed,
      )
    else if (j.kind === 'wav') result = wav(j.track)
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
    self.postMessage({ result })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
