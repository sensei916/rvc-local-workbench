import { blockFrames } from '../../projects/files'
import { ChunkedPCMStore } from '../../projects/pcm'
import { stretch } from './effects'
import type { Source } from '../../timeline/model'
import type { Track } from '../dsp'

export type ClipInput = {
  rate: number
  length: number
  channels: number
  read: (from: number, until: number) => Promise<Track>
}
// Keep one synthesis hop across packet boundaries. A shared analysis offset keeps
// L/R in time. Search windows use absolute source frames to avoid cumulative drift.
export async function stretchInput(
  src: ClipInput,
  speed: number,
  label: string,
  progress?: (v: number) => void,
): Promise<Source> {
  const { rate, length, channels } = src,
    frames = Math.max(1, Math.round(length / speed))
  const hop = Math.min(Math.round(0.022 * rate), Math.floor(length / 4))
  const radius = Math.round(hop * 0.48),
    stride = Math.max(1, Math.floor(rate / 11025))
  async function* blocks() {
    if (hop < 16) {
      yield stretch(await src.read(0, length), speed).channels
      return
    }
    let dest = 0,
      carry = Array.from({ length: channels }, () => new Float32Array(0))
    for (let pos = 0; pos < frames; pos += blockFrames) {
      const count = Math.min(blockFrames, frames - pos)
      const lo = Math.max(0, Math.min(length - hop, Math.round(dest * speed)) - radius - 2 * stride)
      const hi = Math.min(length, Math.round((pos + count) * speed) + 2 * hop + radius + 2 * stride)
      const input = (await src.read(lo, hi)).channels
      const batch = carry.map((c) => {
        const x = new Float32Array(count + 2 * hop)
        x.set(c)
        return x
      })
      for (; dest < pos + count; dest += hop) {
        const expected = Math.round(dest * speed),
          target = Math.max(0, Math.min(expected, length - hop))
        const l = Math.min(hop, frames - dest),
          at = dest - pos
        let best = target,
          score = -2
        if (dest) {
          const test = (i: number) => {
            let a = 1e-16,
              b = 1e-16,
              z = 0
            for (let j = 0; j < l; j += stride) {
              const u = batch[0][at + j],
                v = input[0][i - lo + j]
              a += u * u
              b += v * v
              z += u * v
            }
            const s = z / Math.sqrt(a * b) - (0.04 * Math.abs(i - target)) / radius
            if (s > score) {
              score = s
              best = i
            }
          }
          for (
            let i = Math.max(0, target - radius);
            i <= Math.min(target + radius, length - hop);
            i += stride * 2
          )
            test(i)
          const coarse = best
          for (
            let i = Math.max(0, coarse - 2 * stride);
            i <= Math.min(coarse + 2 * stride, length - hop);
            i++
          )
            test(i)
        }
        for (let i = 0; i < 2 * hop && i + dest < frames; i++) {
          const w = dest && i < hop ? 0.5 - 0.5 * Math.cos((Math.PI * i) / hop) : 1
          for (let c = 0; c < channels; c++)
            batch[c][at + i] = batch[c][at + i] * (1 - w) + (input[c][best - lo + i] ?? 0) * w
        }
      }
      carry = batch.map((x) => x.slice(count))
      yield batch.map((x) => x.subarray(0, count))
    }
  }
  return ChunkedPCMStore.write(
    { rate, length: frames, channels },
    label,
    'vocal',
    blocks(),
    progress,
  )
}
