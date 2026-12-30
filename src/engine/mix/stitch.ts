import { cosine } from '../dsp'
import { blockFrames } from '../../projects/files'
import { ChunkedPCMStore } from '../../projects/pcm'
import type { Source } from '../../timeline/model'
import type { Progress } from '../store'

export type Slice = { at: number; vocal: Source; backing?: Source }
export async function stitch(slices: Slice[], length: number, name: string, on: Progress) {
  const first = slices[0]
  if (!first || first.at !== 0) throw Error('NATIVE ORIGIN')
  const rate = first.vocal.rate
  async function write(key: 'vocal' | 'backing') {
    const original = first[key]!
    let end = 0
    const entries = slices.map(({ at, ...slice }) => {
      const source = slice[key]
      if (
        !source ||
        source.channels !== original.channels ||
        source.rate !== rate ||
        at > end ||
        at + source.length <= end ||
        !Number.isSafeInteger(at) ||
        at < 0
      )
        throw Error('NATIVE GAP')
      const overlap = end - at
      end = at + source.length
      return { at, end, source, overlap, reader: undefined as ChunkedPCMStore | undefined }
    })
    if (Math.abs(end - length) > 1) throw Error('NATIVE LENGTH')
    async function* blocks() {
      for (let pos = 0; pos < length; pos += blockFrames) {
        const hi = Math.min(pos + blockFrames, length)
        const out = Array.from({ length: original.channels }, () => new Float32Array(hi - pos))
        for (const e of entries) {
          if (e.at >= hi || e.end <= pos) continue
          const a = Math.max(pos, e.at),
            b = Math.min(hi, e.end)
          const r = (e.reader ??= await ChunkedPCMStore.open(e.source))
          const x = await r.read(a - e.at, b - e.at)
          for (let i = a; i < b; i++) {
            const w = i - e.at < e.overlap ? cosine((i - e.at + 1) / (e.overlap + 1)) : 1
            for (let k = 0; k < out.length; k++)
              out[k][i - pos] = out[k][i - pos] * (1 - w) + x.channels[k][i - a] * w
          }
          if (b === e.end) e.reader = undefined
        }
        if (hi === length && end === length - 1)
          for (const ch of out) ch[ch.length - 1] = ch[ch.length - 2] ?? 0
        yield out
      }
    }
    return ChunkedPCMStore.write(
      { length, rate, channels: original.channels },
      name + (key === 'vocal' ? ' · Vocal' : ' · Backing'),
      key,
      blocks(),
      (f) => on('arrange', first.backing ? (key === 'vocal' ? f / 2 : 0.5 + f / 2) : f, 'Join'),
    )
  }
  return {
    vocal: await write('vocal'),
    backing: first.backing ? await write('backing') : undefined,
  }
}
