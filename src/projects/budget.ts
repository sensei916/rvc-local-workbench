import { audible, lengthSeconds, sourceOf, type Project } from '../timeline/model'
import type { Voice } from '../contracts/engine'

export const maxMasterFrames = 96_000_000

// This is a planning figure, not a quota check. Browser-reported quotas can
// exceed the writable size of a temporary profile. Never change the rate,
// drop a lane or reject a job solely on this estimate.
export function mixBudget(p: Project, voices: readonly Pick<Voice, 'id' | 'rate'>[]) {
  const lanes = audible(p)
  if (!lanes.length) return
  let rate = p.master.rate
  if (!rate) {
    const roster = new Map(voices.map((v) => [v.id, v.rate]))
    for (const lane of lanes)
      for (const clip of lane.clips) {
        const input = clip.voice ? roster.get(clip.voice) : sourceOf(p, clip).rate
        if (!input) return
        rate = Math.max(rate, input)
      }
  }
  const frames = Math.round(lengthSeconds(p) * rate)
  const files = lanes.length + Number(lanes.some((x) => x.send)) + 2
  const bytes = (frames * 2 * 4 + 44) * files
  return { rate, frames, files, bytes, exceeds: frames > maxMasterFrames }
}

export function requireOutputSize(frames: number) {
  if (frames > maxMasterFrames) throw Error('MIX FRAME LIMIT')
  if (!Number.isSafeInteger(frames) || frames < 1) throw Error('NO AUDIBLE TRACK')
}
