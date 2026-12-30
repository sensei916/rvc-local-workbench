import { TakeWriter, type Recording } from '../../projects/takes'
import pcmUrl from './pcm.worklet.js?url&no-inline'

export type Microphone = { id: string; label: string }
export type TakeOptions = {
  signal: AbortSignal
  onLevel: (rms: number, seconds: number) => void
  onInputs: (devices: Microphone[], current: string) => void
  disconnected: () => void
  failed: (e: unknown) => void
}
function release(stream?: MediaStream) {
  for (const t of stream?.getTracks() ?? []) t.stop()
}
function acquire(id: string, signal: AbortSignal) {
  if (!navigator.mediaDevices?.getUserMedia) throw Error('CAPTURE SECURE CONTEXT')
  signal.throwIfAborted()
  const query = navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
      ...(id ? { deviceId: { exact: id } } : {}),
    },
  })
  return new Promise<MediaStream>((resolve, reject) => {
    let done = false
    const finish = () => {
      done = true
      clearTimeout(limit)
      signal.removeEventListener('abort', abort)
    }
    const abort = () => {
      finish()
      reject(signal.reason)
    }
    const limit = setTimeout(() => {
      finish()
      reject(Error('CAPTURE PERMISSION TIMEOUT'))
    }, 25000)
    signal.addEventListener('abort', abort, { once: true })
    query.then(
      (value) => {
        if (done || signal.aborted) release(value)
        else {
          finish()
          resolve(value)
        }
      },
      (e) => {
        finish()
        reject(e)
      },
    )
  })
}

export async function openTake({ signal, onLevel, onInputs, disconnected, failed }: TakeOptions) {
  let stream = await acquire('', signal)
  let context: AudioContext | undefined
  let writer: TakeWriter | undefined
  let node: AudioWorkletNode | undefined
  let mic: MediaStreamAudioSourceNode | undefined
  let closed = false,
    paused = false,
    connected = false,
    syncing = false
  let finishJob: Promise<Recording | undefined> | undefined
  let ack: () => void = () => {}
  const drained = new Promise<void>((resolve) => {
    ack = resolve
  })
  const devices = async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      if (!closed)
        onInputs(
          list
            .filter((m) => m.kind === 'audioinput' && m.deviceId)
            .map((m) => ({ id: m.deviceId, label: m.label })),
          stream.getAudioTracks()[0]?.getSettings().deviceId ?? '',
        )
    } catch {
      /* Some browsers restrict device labels. The granted default still works. */
    }
  }
  function pause() {
    paused = true
    node?.port.postMessage('pause')
    writer?.flush()
  }
  function lost(ev: Event) {
    if (closed || ev.target !== stream.getAudioTracks()[0]) return
    connected = false
    pause()
    disconnected()
    void devices()
  }
  function bind(next: MediaStream) {
    const prior = stream
    const newMic = context!.createMediaStreamSource(next)
    const track = next.getAudioTracks()[0]
    if (!track || track.readyState === 'ended') throw Error('CAPTURE LOST')
    prior.getAudioTracks()[0]?.removeEventListener('ended', lost)
    mic?.disconnect()
    newMic.connect(node!)
    stream = next
    mic = newMic
    connected = true
    track.addEventListener('ended', lost)
    if (prior !== next) release(prior)
    void devices()
  }
  async function change(id: string) {
    if (syncing || closed || finishJob) return
    syncing = true
    const started = !paused
    pause()
    try {
      const next = await acquire(id, signal)
      if (closed || finishJob || signal.aborted) {
        release(next)
        return
      }
      try {
        bind(next)
      } catch (e) {
        release(next)
        throw e
      }
      await context?.resume()
    } finally {
      syncing = false
      if (!closed && started && connected && !finishJob) resume()
    }
  }
  function resume() {
    if (!connected || closed || syncing || finishJob) return
    paused = false
    void context?.resume().catch(failed)
    node?.port.postMessage('resume')
  }
  function hide() {
    if (document.hidden) writer?.flush()
  }
  function abort() {
    void finish(false).catch(() => {})
  }
  function finish(discard = false) {
    if (finishJob) return finishJob
    finishJob = finalize(discard)
    return finishJob
  }
  async function finalize(discard: boolean) {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      // Flush the worklet's last partial packet while the graph is still running.
      if (node && !discard && context?.state === 'running') {
        node.port.postMessage('stop')
        await Promise.race([
          drained,
          new Promise<void>((r) => {
            timer = setTimeout(r, 1600)
          }),
        ])
      }
    } finally {
      closed = true
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      navigator.mediaDevices.removeEventListener('devicechange', devices)
      window.removeEventListener('pagehide', abort)
      document.removeEventListener('visibilitychange', hide)
      stream.getAudioTracks()[0]?.removeEventListener('ended', lost)
      mic?.disconnect()
      node?.disconnect()
      node?.port.close()
      release(stream)
      void context?.close().catch(() => {})
    }
    return writer?.finish(discard)
  }
  try {
    signal.throwIfAborted()
    const audio = (context = new AudioContext())
    const startup = async () => {
      if (!audio.audioWorklet) throw Error('CAPTURE WORKLET')
      await audio.audioWorklet.addModule(pcmUrl)
      await audio.resume()
    }
    let guard: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        startup(),
        new Promise<never>((_, reject) => {
          guard = setTimeout(() => reject(Error('CAPTURE START TIMEOUT')), 8000)
        }),
      ])
    } finally {
      clearTimeout(guard)
    }
    signal.throwIfAborted()
    writer = await TakeWriter.open(audio.sampleRate, (err) => {
      if (!finishJob) {
        failed(err)
        abort()
      }
    })
    signal.throwIfAborted()
    const sink = writer
    node = new AudioWorkletNode(audio, 'vela-pcm')
    node.port.onmessage = ({ data }) => {
      if (closed) return
      if (!data) {
        ack()
        return
      }
      sink.append(data)
      let total = 0
      for (const sample of data) total += sample * sample
      if (!signal.aborted) onLevel(Math.sqrt(total / data.length), sink.length / audio.sampleRate)
    }
    node.addEventListener('processorerror', () => {
      if (!closed) {
        failed(Error('CAPTURE PROCESSOR'))
        abort()
      }
    })
    bind(stream)
    node.connect(audio.destination)
    signal.addEventListener('abort', abort, { once: true })
    navigator.mediaDevices.addEventListener('devicechange', devices)
    window.addEventListener('pagehide', abort)
    document.addEventListener('visibilitychange', hide)
    return { pause, resume, change, finish }
  } catch (e) {
    await finish(true).catch(() => {})
    throw e
  }
}
export type TakeDevice = Awaited<ReturnType<typeof openTake>>
