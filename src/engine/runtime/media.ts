import { check, type Track } from '../dsp'
import pcmUrl from './pcm.worklet.js?url&no-inline'
import { inspectMp3Duration } from './mp3'
export function track(a: AudioBuffer | Track): Track {
  if ('channels' in a) return a
  if (a.numberOfChannels < 1 || a.numberOfChannels > 2) throw Error('CHANNELS')
  return {
    channels: Array.from({ length: a.numberOfChannels }, (_, i) =>
      a.getChannelData(i),
    ),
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
  const bytes = await file.arrayBuffer(),
    v = new DataView(bytes)
  let r = 48000
  if (
    bytes.byteLength >= 44 &&
    v.getUint32(0) === 0x52494646 &&
    v.getUint32(8) === 0x57415645 &&
    v.getUint32(12) === 0x666d7420
  )
    r = v.getUint32(24, true)
  if (
    file.type === 'audio/mpeg' ||
    (file instanceof File && /\.mp3$/i.test(file.name))
  )
    r = (await inspectMp3Duration(file, signal))?.sampleRate ?? r
  signal?.throwIfAborted()
  const b = await new OfflineAudioContext(
    2,
    1,
    r >= 8000 && r <= 96000 ? r : 48000,
  ).decodeAudioData(bytes)
  signal?.throwIfAborted()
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
        Math.sqrt(
          data.reduce((v: number, s: number) => v + s * s, 0) / data.length,
        ),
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
) {
  signal?.throwIfAborted()
  const mimeType =
    format === 'webm' ? 'video/webm;codecs=vp8,opus' : 'video/mp4'
  if (!MediaRecorder.isTypeSupported(mimeType))
    throw Error('UNSUPPORTED · ' + mimeType)
  const ctx = new AudioContext({ sampleRate: 48000 })
  let stream: MediaStream | undefined,
    raf = 0
  try {
    await ctx.resume()
    signal?.throwIfAborted()
    const src = ctx.createBufferSource(),
      sink = ctx.createMediaStreamDestination()
    src.buffer = audioBuffer(t)
    src.connect(sink)
    stream = canvas.captureStream(30)
    stream.addTrack(sink.stream.getAudioTracks()[0])
    const recorder = new MediaRecorder(stream, {
      mimeType,
      audioBitsPerSecond: 256000,
    })
    return await new Promise<Blob>((resolve, reject) => {
      const chunks: Blob[] = []
      const abort = () => {
        if (recorder.state !== 'inactive') recorder.stop()
        reject(signal?.reason)
      }
      signal?.addEventListener('abort', abort, { once: true })
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = () => {
        signal?.removeEventListener('abort', abort)
        reject(Error('RECORDER'))
      }
      recorder.onstop = () => {
        signal?.removeEventListener('abort', abort)
        if (chunks.length)
          resolve(new Blob(chunks, { type: recorder.mimeType }))
        else reject(Error('EMPTY'))
      }
      src.onended = () => {
        if (recorder.state === 'recording') recorder.stop()
      }
      const start = ctx.currentTime
      const frame = () => {
        try {
          draw?.(ctx.currentTime - start)
          raf = requestAnimationFrame(frame)
        } catch (e) {
          reject(e)
        }
      }
      recorder.start(1000)
      src.start()
      frame()
    })
  } finally {
    cancelAnimationFrame(raf)
    stream?.getTracks().forEach((x) => x.stop())
    await ctx.close()
  }
}
