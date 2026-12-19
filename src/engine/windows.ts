import { cosine, type PCM } from './dsp'
export const windowFrames = 400,
  overlap = 40,
  context = 100
export function join(out: PCM, block: PCM, offset: number, fade: number) {
  for (let i = 0; i < block.length && offset + i < out.length; i++) {
    const t = offset && i < fade ? cosine((i + 1) / (fade + 1)) : 1
    out[offset + i] = out[offset + i] * (1 - t) + block[i] * t
  }
}

export function* windows(frames: number) {
  for (let pos = 0; pos < frames; pos += windowFrames - overlap) {
    const count = Math.min(windowFrames, frames - pos)
    yield { pos, count, start: pos - context, n: count + 2 * context }
    if (pos + count >= frames) break
  }
}
