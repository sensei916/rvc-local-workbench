// The render graph can be prepared without loading microphone or codec modules.
import { check, type Track } from '../dsp'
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
