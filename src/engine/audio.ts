import { unpack } from './packed'
import { check, resample, type Track, type PCM, cosine } from './dsp'
export { wav } from './mix/wave'
export async function mp3({ rate, channels }: Track) {
  const { Mp3Encoder } = await import('@breezystack/lamejs')
  const r = [32000, 44100, 48000].includes(rate) ? rate : 48000
  const samples = channels.map((x) =>
    Int16Array.from(resample(check(x), rate, r), (v) =>
      Math.round(Math.max(-1, Math.min(1, v)) * 32767),
    ),
  )
  const enc = new Mp3Encoder(samples.length, r, 320),
    out: Uint8Array<ArrayBuffer>[] = []
  for (let i = 0; i < samples[0].length; i += 1152)
    out.push(
      enc.encodeBuffer(samples[0].subarray(i, i + 1152), samples[1]?.subarray(i, i + 1152)).slice(),
    )
  out.push(enc.flush().slice())
  return new Blob(out, { type: 'audio/mpeg' })
}
export async function speak(
  root: string,
  text: string,
  language: string,
  voice: string,
  style: number,
  speed: number,
): Promise<Track> {
  const init = (await import(/* @vite-ignore */ root + 'espeak-ng.js')).default
  const payload = await unpack(root, 'tts')
  const module = await init({ getPreloadedPackage: () => payload }),
    s = new module.eSpeakNGWorker(),
    parts: Int16Array[] = []
  try {
    if (s.set_voice(language + '+' + voice, language) !== 0) throw Error('TTS')
    s.rate = speed
    s.range = style
    s.synthesize(text.replace(/[<>]/g, ' '), (a: Int16Array) => {
      parts.push(a)
      return 0
    })
    const x = new Float32Array(parts.reduce((n, a) => n + a.length, 0))
    let j = 0
    for (const part of parts) for (const v of part) x[j++] = v / 32768
    if (!x.some((v) => v)) throw Error('TTS')
    return { rate: s.samplerate, channels: [check(x)] }
  } finally {
    module.destroy(s)
  }
}
export type Segment = { start: number; id: string }
export async function chorus(
  tracks: Map<string, PCM>,
  segments: Segment[],
  rate: number,
  n: number,
  crossfadeMs = 60,
) {
  const ctx = new OfflineAudioContext(1, n, rate)
  for (const [id, x] of tracks) {
    const b = ctx.createBuffer(1, n, rate)
    b.copyToChannel(x.slice(), 0)
    const source = ctx.createBufferSource()
    source.buffer = b
    const gain = ctx.createGain()
    source.connect(gain).connect(ctx.destination)
    gain.gain.setValueAtTime(segments[0].id === id ? 1 : 0, 0)
    for (let j = 1; j < segments.length; j++) {
      const t = segments[j].start,
        prev = segments[j - 1],
        next = segments[j + 1]?.start ?? n / rate
      const dt = Math.min(
        Math.max(0.001, Math.min(0.5, crossfadeMs / 1000)),
        (t - prev.start) / 2,
        (next - t) / 2,
      )
      if (segments[j].id === prev.id || ![prev.id, segments[j].id].includes(id)) continue
      gain.gain.setValueCurveAtTime(
        Float32Array.from({ length: 129 }, (_, i) =>
          cosine(segments[j].id === id ? i / 128 : 1 - i / 128),
        ),
        t - dt / 2,
        dt,
      )
    }
    source.start()
  }
  return check((await ctx.startRendering()).getChannelData(0))
}
