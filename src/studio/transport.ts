import { useEffect, useMemo, useRef, useState } from 'react'
import type { PlayClock } from './ClockView'
import { draftSource } from '../workers/studio'
import { ChunkedPCMStore } from '../projects/pcm'
import { audioBuffer } from '../engine/runtime/media'
import { clamp } from '../engine/dsp'
import { revision, seconds, type Region, type Source, type Project } from '../timeline/model'

type Head = { start: number; offset: number; end: number; repeat?: number }
export function usePlayback(issue: (e: unknown) => void) {
  const ctx = useRef<AudioContext | undefined>(undefined)
  const live = useRef(new Set<AudioBufferSourceNode>())
  const bus = useRef<GainNode | undefined>(undefined)
  const gain = useRef<GainNode | undefined>(undefined)
  const cache = useRef<{ key: string; source: Source } | undefined>(undefined)
  const last = useRef<{ s: Source; region?: Region } | undefined>(undefined)
  const clock = useRef<Head>({ start: 0, offset: 0, end: 0 })
  const loading = useRef<AbortController | undefined>(undefined)
  const token = useRef(0),
    raf = useRef(0)
  const [playing, isPlaying] = useState(false)
  const levels = useRef<AnalyserNode[]>([])
  const observers = useRef(new Set<(s: number) => void>())
  const feed = useMemo<PlayClock>(
    () => ({
      read: current,
      onFrame(fn) {
        observers.current.add(fn)
        return () => {
          observers.current.delete(fn)
        }
      },
      channels: () => levels.current,
    }),
    [],
  )
  function setTime(time: number) {
    for (const notify of observers.current) notify(time)
  }
  const [volume, setVolume] = useState(0.82),
    [waiting, wait] = useState(false)
  function current() {
    const h = clock.current
    if (!ctx.current || !live.current.size) return h.offset
    const position = h.offset + Math.max(0, ctx.current.currentTime - h.start)
    if (h.repeat !== undefined && h.end > h.repeat && position >= h.end)
      return h.repeat + ((position - h.end) % (h.end - h.repeat))
    return Math.min(h.end, position)
  }
  function retire(fade: boolean, start?: number) {
    const audio = ctx.current,
      b = bus.current
    const now = start ?? audio?.currentTime ?? 0
    if (fade && b && audio) {
      b.gain.cancelScheduledValues(now)
      b.gain.setValueAtTime(b.gain.value, now)
      b.gain.linearRampToValueAtTime(0, now + 0.012)
    }
    for (const n of live.current) {
      n.onended = () => {
        n.disconnect()
        n.buffer = null
      }
      try {
        n.stop(now + (fade ? 0.013 : 0))
      } catch {
        n.disconnect()
      }
    }
    live.current.clear()
    if (b) {
      if (fade)
        setTimeout(() => b.disconnect(), 48 + 1000 * Math.max(0, now - (audio?.currentTime ?? 0)))
      else b.disconnect()
    }
    bus.current = undefined
    cancelAnimationFrame(raf.current)
  }
  function stop(reset = false) {
    token.current++
    loading.current?.abort()
    loading.current = undefined
    const position = reset ? 0 : current()
    retire(true)
    clock.current = { offset: position, start: 0, end: 0 }
    setTime(position)
    isPlaying(false)
    wait(false)
    if (reset) last.current = undefined
  }
  // Some browsers never settle resume() if the OS output was removed.
  // Keep the playback position and the render, discard only the broken sink.
  function outputFailure(audio: AudioContext, generation: number) {
    if (ctx.current !== audio || generation !== token.current) return
    stop()
    gain.current?.disconnect()
    gain.current = undefined
    levels.current = []
    ctx.current = undefined
    void audio.close().catch(() => {})
    issue(Error('OUTPUT UNAVAILABLE'))
  }
  function startOutput(audio: AudioContext, generation: number) {
    const base = audio.currentTime
    const timer = window.setTimeout(() => {
      if (audio.state !== 'running' || audio.currentTime <= base) outputFailure(audio, generation)
    }, 5000)
    void audio.resume().catch(() => {
      clearTimeout(timer)
      outputFailure(audio, generation)
    })
  }
  function connect(audio: AudioContext, head: Head) {
    retire(true, head.start)
    if (!gain.current) {
      gain.current = audio.createGain()
      gain.current.connect(audio.destination)
      // Metering is a passive side branch. Duplicate mono onto the two
      // monitor channels without changing rendered PCM or the playback path.
      const tap = audio.createGain()
      tap.channelCount = 2
      tap.channelCountMode = 'explicit'
      const splitter = audio.createChannelSplitter(2)
      gain.current.connect(tap).connect(splitter)
      levels.current = [0, 1].map((i) => {
        const n = audio.createAnalyser()
        n.fftSize = 2048
        splitter.connect(n, i)
        return n
      })
    }
    gain.current.gain.value = volume
    const b = (bus.current = audio.createGain())
    b.connect(gain.current)
    b.gain.setValueAtTime(0, head.start)
    b.gain.linearRampToValueAtTime(1, head.start + 0.012)
    clock.current = head
    isPlaying(true)
    wait(false)
    const paint = () => {
      if (bus.current !== b) return
      setTime(current())
      raf.current = requestAnimationFrame(paint)
    }
    raf.current = requestAnimationFrame(paint)
    return b
  }
  // Standalone, gain-matched short auditions never replace project files.
  function playAudio(file: AudioBuffer, _id: string, from = 0, until = file.duration) {
    const follow = live.current.size > 0 && !last.current && clock.current.end === until
    token.current++
    loading.current?.abort()
    loading.current = undefined
    last.current = undefined
    if (follow) from = current() + 0.01
    const audio = (ctx.current ??= new AudioContext())
    startOutput(audio, token.current)
    const head = {
      offset: from >= until ? 0 : from,
      start: audio.currentTime + 0.01,
      end: Math.min(file.duration, until),
    }
    const b = connect(audio, head),
      n = audio.createBufferSource()
    n.buffer = file
    n.connect(b)
    live.current.add(n)
    n.onended = () => {
      if (live.current.has(n)) stop(true)
    }
    n.start(head.start, head.offset, head.end - head.offset)
  }
  async function toggle(
    s?: Source,
    force = false,
    from = clock.current.offset,
    project?: Project,
    region?: Region,
    follow = false,
  ) {
    if ((playing || waiting) && !force) {
      stop()
      return
    }
    if (!s) return
    const generation = ++token.current
    loading.current?.abort()
    const ac = (loading.current = new AbortController())
    wait(true)
    try {
      const audio = (ctx.current ??= new AudioContext())
      // Resume while the gesture is active. Queue audio without waiting for
      // the first system callback (which may depend on a scheduled source).
      startOutput(audio, generation)
      const key = project ? 'draft/' + project.id + '/' + revision(project) : s.id
      const source =
        cache.current?.key === key
          ? cache.current.source
          : project
            ? await draftSource(project, { signal: ac.signal })
            : s
      ac.signal.throwIfAborted()
      const reader = await ChunkedPCMStore.open(source),
        rate = source.rate
      cache.current = { key, source }
      const startFrame = region
        ? clamp(Math.round(seconds(region.from) * rate), 0, source.length - 1)
        : 0
      const endFrame = region
        ? clamp(Math.round(seconds(region.until) * rate), startFrame + 1, source.length)
        : source.length
      let pos = Math.round(from * rate)
      if (pos < startFrame || pos >= endFrame) pos = startFrame
      const looping = !!region && endFrame - startFrame > 1
      const duration = endFrame / rate
      const head: Head = {
        start: 0,
        offset: pos / rate,
        end: duration,
        repeat: looping ? startFrame / rate : undefined,
      }
      let queued = 0,
        ended = false,
        scheduling = false
      let b: GainNode | undefined
      // Keep a few seconds in the Web Audio graph. Exact integer sample scheduling
      // separates waveform painting cadence from playback time.
      const fill = async () => {
        if (scheduling || ended || generation !== token.current) return
        scheduling = true
        try {
          while (!ended && (!b || live.current.size < 3) && generation === token.current) {
            const shortLoop = looping && endFrame - startFrame <= rate * 6
            const lo = shortLoop ? startFrame : pos,
              hi = shortLoop ? endFrame : Math.min(endFrame, pos + Math.ceil(rate * 2))
            const file = audioBuffer(await reader.read(lo, hi))
            if (generation !== token.current) return
            if (!b) {
              head.start = audio.currentTime + 0.025
              // Buffer the replacement first. Only retire the prior source when
              // this one starts so both run on the same master volume bus.
              if (follow && live.current.size) {
                const aligned = Math.round((current() + 0.025) * rate)
                if (aligned >= lo && aligned < hi) {
                  pos = aligned
                  head.offset = pos / rate
                }
              }
              last.current = { s: source, region }
              b = connect(audio, head)
            }
            const node = audio.createBufferSource()
            node.buffer = file
            node.connect(b)
            live.current.add(node)
            const next = head.start + queued / rate
            if (next < audio.currentTime - 0.002) head.start += audio.currentTime + 0.02 - next
            node.onended = () => {
              if (!live.current.delete(node)) return
              node.disconnect()
              node.buffer = null
              if (generation !== token.current) return
              if (ended && !live.current.size) stop(true)
              else void fill().catch(failed)
            }
            node.loop = shortLoop
            node.start(head.start + queued / rate, (pos - lo) / rate)
            queued += hi - pos
            pos = hi
            if (shortLoop) ended = true
            else if (pos === endFrame) {
              if (looping) pos = startFrame
              else ended = true
            }
          }
        } finally {
          scheduling = false
        }
      }
      const failed = (e: unknown) => {
        if (generation === token.current) {
          stop()
          issue(e)
        }
      }
      await fill()
    } catch (e) {
      if (generation === token.current) {
        stop()
        issue(e)
      }
    }
  }
  function seek(t: number) {
    const prior = last.current
    if (live.current.size && prior) void toggle(prior.s, true, t, undefined, prior.region)
    else {
      if (live.current.size) stop()
      clock.current.offset = Math.max(0, t)
      setTime(clock.current.offset)
    }
  }
  function level(v: number) {
    setVolume(v)
    if (gain.current && ctx.current)
      gain.current.gain.setTargetAtTime(v, ctx.current.currentTime, 0.01)
  }
  useEffect(
    () => () => {
      stop(true)
      void ctx.current?.close()
    },
    [],
  )
  return { playing, feed, volume, waiting, toggle, seek, stop, level, playAudio, current }
}
