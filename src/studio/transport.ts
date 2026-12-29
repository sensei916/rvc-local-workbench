import { useEffect, useRef, useState } from 'react'
import { readAudio, draftAudio } from '../workers/studio'
import { clamp } from '../engine/dsp'
import type { Source, Project } from '../timeline/model'
export function usePlayback(issue: (e: unknown) => void) {
  const ctx = useRef<AudioContext | undefined>(undefined),
    node = useRef<AudioBufferSourceNode | undefined>(undefined),
    cached = useRef<{ id: string; audio: AudioBuffer } | undefined>(undefined)
  const [playing, isPlaying] = useState(false),
    [time, setTime] = useState(0),
    [volume, setVolume] = useState(0.82),
    [waiting, wait] = useState(false)
  const start = useRef(0),
    offset = useRef(0),
    gain = useRef<GainNode | undefined>(undefined),
    token = useRef(0),
    raf = useRef(0),
    rangeEnd = useRef(0)
  const loading = useRef<AbortController | undefined>(undefined)
  const current = () =>
    node.current && ctx.current
      ? clamp(ctx.current.currentTime - start.current + offset.current, 0, rangeEnd.current)
      : offset.current
  function stop(reset = false) {
    ++token.current
    loading.current?.abort()
    loading.current = undefined
    const t = reset ? 0 : current()
    cancelAnimationFrame(raf.current)
    if (node.current) {
      node.current.onended = null
      node.current.stop()
      node.current.disconnect()
      node.current = undefined
    }
    isPlaying(false)
    wait(false)
    offset.current = t
    setTime(t)
  }
  function playAudio(file: AudioBuffer, id: string, from = 0, until = file.duration) {
    stop(true)
    const audio = (ctx.current ??= new AudioContext())
    void audio.resume().catch(issue)
    const g = (gain.current ??= audio.createGain())
    g.disconnect()
    g.connect(audio.destination)
    g.gain.value = volume
    const n = (node.current = audio.createBufferSource())
    n.buffer = file
    n.connect(g)
    cached.current = { id, audio: file }
    offset.current = from >= until ? 0 : from
    start.current = audio.currentTime
    rangeEnd.current = Math.min(file.duration, until)
    n.onended = () => {
      if (n === node.current) stop(true)
    }
    n.start(start.current, offset.current, rangeEnd.current - offset.current)
    isPlaying(true)
    const paint = () => {
      if (node.current !== n) return
      setTime(current())
      raf.current = requestAnimationFrame(paint)
    }
    paint()
  }
  async function toggle(s?: Source, force = false, from = offset.current, project?: Project) {
    if ((playing || waiting) && !force) {
      stop()
      return
    }
    if (!s) return
    const n = ++token.current
    loading.current?.abort()
    const ac = (loading.current = new AbortController())
    const id = project ? 'draft/' + project.id + '/' + project.updated : s.id
    wait(true)
    try {
      const audio = (ctx.current ??= new AudioContext())
      await audio.resume()
      const file =
        cached.current?.id === id
          ? cached.current.audio
          : project
            ? await draftAudio(project, { signal: ac.signal })
            : await readAudio(s, { signal: ac.signal })
      if (n === token.current) playAudio(file, id, from)
    } catch (e) {
      if (n === token.current) {
        wait(false)
        issue(e)
      }
    }
  }
  function seek(t: number) {
    if (node.current && cached.current) {
      const c = cached.current
      playAudio(c.audio, c.id, t)
    } else {
      offset.current = Math.max(0, t)
      setTime(offset.current)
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
  return { playing, time, volume, waiting, toggle, seek, stop, level, playAudio, current }
}
