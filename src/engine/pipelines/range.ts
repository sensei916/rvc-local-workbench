import { check, type Track } from '../dsp'
import type { Segment } from '../audio'
export type RangeSec = readonly [number, number]
export function excerpt(t: Track, range?: RangeSec) {
  const r = t.rate,
    n = t.channels[0]?.length
  if (
    !Number.isInteger(r) ||
    r < 8000 ||
    r > 192000 ||
    !n ||
    t.channels.length > 2 ||
    t.channels.some((x) => x.length !== n)
  )
    throw Error('TRACK')
  const [a, b] = range ?? [0, n / r]
  if (
    !Number.isFinite(a + b) ||
    a < 0 ||
    b > n / r + 1e-7 ||
    b <= a ||
    (range && b - a > 10.0000001)
  )
    throw Error('RANGE')
  const left = Math.round(a * r),
    right = Math.round(b * r)
  if (right <= left) throw Error('EMPTY')
  const from = Math.max(0, left - r),
    until = Math.min(n, right + r)
  const input = {
    rate: r,
    channels: t.channels.map((x) => check(range ? x.slice(from, until) : x)),
  }
  const trim = (out: Track) => {
    const offset = Math.round(((left - from) * out.rate) / r),
      length = Math.round(((right - left) * out.rate) / r)
    return {
      rate: out.rate,
      channels: out.channels.map((x) => {
        if (x.length < offset + length - 1 || !length) throw Error('TRIM')
        const y =
          offset === 0 && length === x.length
            ? x
            : x.slice(offset, offset + length)
        if (y.length === length) return check(y)
        const z = new Float32Array(length)
        z.set(y)
        z[length - 1] = y.at(-1) ?? 0
        return check(z)
      }),
    }
  }
  return { input, trim, from: from / r, until: until / r }
}
export function timeline(
  segments: Segment[],
  from: number,
  until: number,
  duration: number,
) {
  if (
    !segments.length ||
    segments[0].start !== 0 ||
    segments.some(
      ({ start, id }, i) =>
        !id ||
        !Number.isFinite(start) ||
        start >= duration ||
        (i && start <= segments[i - 1].start),
    )
  )
    throw Error('TIMELINE')
  return [
    { start: 0, id: segments.findLast((x) => x.start <= from)!.id },
    ...segments
      .filter((x) => x.start > from && x.start < until)
      .map((x) => ({ ...x, start: x.start - from })),
  ]
}
