import { check, type Track } from '../dsp'
import pcmUrl from './pcm.worklet.js?url&no-inline'
import { inspectMp3Duration } from './mp3'
export function track(a: AudioBuffer | Track): Track {
  if ('channels' in a) return a
  if (a.numberOfChannels < 1 || a.numberOfChannels > 2) throw Error('CHANNELS')
  return {
    channels: Array.from({ length: a.numberOfChannels }, (_, i) => a.getChannelData(i)),
    rate: a.sampleRate,
  }
}
export function audioBuffer(t: Track) {
  const b = new AudioBuffer({
    length: t.channels[0].length,
    numberOfChannels: t.channels.length,
    sampleRate: t.rate,
  })
  t.channels.forEach((c, i) => b.getChannelData(i).set(check(c)))
  return b
}
export async function decodeAudio(file: Blob, signal?: AbortSignal) {
  signal?.throwIfAborted()
  if (!file.size || file.size > 512 * 1024 * 1024) throw Error('AUDIO SIZE')
  // Web Audio resamples to the OfflineAudioContext clock. Read the
  // file clock first, including FLAC, AAC, MP4, Opus and nonstandard WAVs.
  const head = new DataView(await file.slice(0, 44).arrayBuffer())
  let r: number | undefined
  if (
    head.byteLength === 44 &&
    head.getUint32(0) === 0x52494646 &&
    head.getUint32(8) === 0x57415645 &&
    head.getUint32(12) === 0x666d7420
  ) {
    r = head.getUint32(24, true)
    const channels = head.getUint16(22, true),
      stride = head.getUint16(32, true)
    if (channels < 1 || channels > 2) throw Error('CHANNELS')
    if (
      [1, 3, 65534].includes(head.getUint16(20, true)) &&
      head.getUint32(36) === 0x64617461 &&
      stride > 0
    ) {
      const count = head.getUint32(40, true) / stride
      if (count * channels > 192000000 || count > r * 14400) throw Error('AUDIO LIMIT')
    }
  } else if (file.type === 'audio/mpeg' || (file instanceof File && /\.mp3$/i.test(file.name))) {
    const meta = await inspectMp3Duration(file, signal)
    if (meta && meta.duration > 14400) throw Error('AUDIO LIMIT')
    r = meta?.sampleRate
  }
  if (!r) r = await (await import('./track-info')).sourceClock(file, signal)
  signal?.throwIfAborted()
  if (!Number.isSafeInteger(r) || r < 8000 || r > 192000) throw Error('AUDIO RATE')
  const bytes = await file.arrayBuffer()
  signal?.throwIfAborted()
  const b = await new OfflineAudioContext(2, 1, r).decodeAudioData(bytes)
  signal?.throwIfAborted()
  if (b.sampleRate !== r) throw Error('AUDIO RATE')
  if (b.numberOfChannels > 2 || b.duration > 4 * 3600 || b.length * b.numberOfChannels > 192000000)
    throw Error('AUDIO LIMIT')
  return b
}
export async function recordMicrophone(
  options: {
    signal?: AbortSignal
    onLevel?: (rms: number, seconds: number) => void
  } = {},
) {
  const { signal, onLevel } = options
  signal?.throwIfAborted()
  const input = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
    },
  })
  let ctx: AudioContext | undefined
  const parts: Float32Array[] = []
  let closed = false,
    count = 0
  const close = () => {
    if (closed) return
    closed = true
    signal?.removeEventListener('abort', close)
    input.getTracks().forEach((t) => t.stop())
    void ctx?.close()
    parts.length = 0
  }
  try {
    signal?.throwIfAborted()
    signal?.addEventListener('abort', close, { once: true })
    ctx = new AudioContext()
    await ctx.audioWorklet.addModule(pcmUrl)
    await ctx.resume()
    const node = new AudioWorkletNode(ctx, 'vela-pcm'),
      rate = ctx.sampleRate
    ctx.createMediaStreamSource(input).connect(node).connect(ctx.destination)
    let complete: () => void
    const finished = new Promise<void>((r) => (complete = r))
    node.port.onmessage = ({ data }) => {
      if (closed) return
      if (!data) {
        complete()
        return
      }
      parts.push(data)
      count += data.length
      onLevel?.(
        Math.sqrt(data.reduce((v: number, s: number) => v + s * s, 0) / data.length),
        count / rate,
      )
    }
    let stopped = false
    return {
      pause: () => node.port.postMessage('pause'),
      resume: () => node.port.postMessage('resume'),
      cancel: () => {
        complete()
        close()
      },
      stop: async () => {
        if (closed || stopped) throw Error('CLOSED')
        stopped = true
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
          signal?.addEventListener('abort', complete, { once: true })
          node.port.postMessage('stop')
          await Promise.race([
            finished,
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(Error('CAPTURE_TIMEOUT')), 5000)
            }),
          ])
          signal?.throwIfAborted()
          if (closed || !count) throw Error('EMPTY')
          const x = new Float32Array(count)
          let offset = 0
          for (const p of parts) {
            x.set(p, offset)
            offset += p.length
          }
          return audioBuffer({ rate, channels: [x] })
        } finally {
          clearTimeout(timer)
          signal?.removeEventListener('abort', complete)
          close()
        }
      },
    }
  } catch (e) {
    close()
    throw e
  }
}
export async function exportVideo(
  canvas: HTMLCanvasElement,
  t: Track,
  format: 'webm' | 'mp4',
  signal?: AbortSignal,
  draw?: (seconds: number) => void,
  onProgress?: import('./worker').Task['onProgress'],
) {
  signal?.throwIfAborted()
  const { encode } = await import('./containers')
  return encode(t, format, { signal, onProgress }, canvas, draw)
}
