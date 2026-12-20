import type { VoiceStudioAdapter, Task } from '../../contracts/engine'
export async function sample(e: VoiceStudioAdapter, index: number, task: Task) {
  if (index === 0)
    return e.synthesizeLocalTts(
      '傍晚的海风，带着一点点清凉。今天，让我们一起听听海浪的声音。',
      { ...task, language: 'cmn', voice: 'm3', speed: 145 },
    )
  if (index === 2)
    return e.synthesizeLocalTts(
      'こんにちは、きょうは、うみが、きれいですね。またあした、あいましょう。',
      { ...task, language: 'ja', voice: 'f3', speed: 168 },
    )
  // An original wordless vowel melody, synthesized with a formant-shaped harmonic series.
  const rate = 40000,
    b = new AudioBuffer({
      sampleRate: rate,
      length: rate * 12,
      numberOfChannels: 1,
    })
  const x = b.getChannelData(0),
    notes = [
      0, 4, 7, 11, 9, 7, 4, 2, 0, 4, 7, 12, 11, 7, 4, 2, 5, 9, 7, 4, 2, 0, 0, 0,
    ]
  let phase = 0
  for (let i = 0; i < x.length; i++) {
    const time = i / rate,
      p = Math.floor(time * 2),
      u = time * 2 - p
    const f =
      261.6256 *
      2 **
        ((notes[p] + 0.12 * Math.sin(time * 33) - 0.32 * Math.exp(-32 * u)) /
          12)
    phase += (2 * Math.PI * f) / rate
    let v = 0
    for (let k = 1; k <= 11; k++) {
      const hz = k * f
      v +=
        Math.sin(phase * k) *
        (0.35 / k +
          0.22 * Math.exp(-(((hz - 820) / 240) ** 2)) +
          0.16 * Math.exp(-(((hz - 1200) / 170) ** 2)) +
          0.05 * Math.exp(-(((hz - 2700) / 450) ** 2)))
    }
    x[i] =
      v *
      0.43 *
      Math.min(1, u * 12, (1 - u) * 6) *
      (0.7 + 0.25 * Math.sin(p * 0.5))
  }
  return b
}
