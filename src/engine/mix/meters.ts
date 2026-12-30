import FFT from 'fft.js'
import { weighted, peaks, check, type PCM } from '../dsp'
import type { Meter } from '../../timeline/model'

export const meterDb = (v: number) => 20 * Math.log10(Math.max(1e-9, v))
export class IntegratedLoudness {
  private filterState = Array.from({ length: 2 }, () => [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ])
  private bins: number[] = []
  private clock = 0
  private hop: number
  constructor(private rate: number) {
    this.hop = Math.round(rate / 10)
  }
  push(ch: PCM[]) {
    const hop = this.hop
    for (const [k, x] of ch.entries()) {
      const y = weighted(x, this.rate, this.filterState[k])
      let i = 0
      while (i < y.length) {
        const bin = Math.floor((this.clock + i) / hop),
          end = Math.min(y.length, (bin + 1) * hop - this.clock)
        let sum = 0
        for (; i < end; i++) sum += y[i] * y[i]
        this.bins[bin] = (this.bins[bin] ?? 0) + sum / hop
      }
    }
    this.clock += ch[0].length
  }
  value(gain = 1) {
    const db = (n: number) => 10 * Math.log10(n) - 0.691
    const bins = this.bins,
      n = Math.floor(this.clock / this.hop)
    const open: number[] = []
    let e = 0
    for (let i = 3; i < n; i++) {
      const v = (bins[i] + bins[i - 1] + bins[i - 2] + bins[i - 3]) * 0.25 * gain * gain
      if (db(v) > -70) {
        open.push(v)
        e += v
      }
    }
    if (!open.length) return -70
    const threshold = (e / open.length) * 0.1
    let sum = 0,
      count = 0
    for (const value of open)
      if (value > threshold) {
        sum += value
        count++
      }
    return count ? db(sum / count) : -70
  }
}

// Delay reporting the last 16 centres until their right-hand FIR context is available.
export class StreamMeter {
  readonly energy: IntegratedLoudness
  private previous?: PCM[]
  private maximum = 0
  private maxPeak = 0
  private left = 0
  private right = 0
  private product = 0
  private clips = 0
  private bands = new Float64Array(40)
  private fft = new FFT(2048)
  private frame = new Float32Array(2048)
  private bins = new Float32Array(4096)
  private cursor = 0
  private next = 0
  private step: number
  private ended = false
  constructor(
    private rate: number,
    frames: number,
  ) {
    this.energy = new IntegratedLoudness(rate)
    this.step = Math.max(2048, Math.floor(frames / 40))
  }
  private interpolate(ch: PCM[], final: boolean) {
    const previous = this.previous
    const context = ch.map((x, i) => {
      const prefix = previous?.[i]
      if (!prefix) return x
      const y = new Float32Array(x.length + prefix.length)
      y.set(prefix)
      y.set(x, prefix.length)
      return y
    })
    const evaluated = peaks(context)
    const start = previous ? Math.max(0, previous[0].length - 16) : 0
    const end = final ? evaluated.length : evaluated.length - 16
    for (let i = start; i < end; i++) this.maxPeak = Math.max(this.maxPeak, evaluated[i])
    this.previous = final ? undefined : context.map((x) => x.slice(-31))
  }
  push(ch: PCM[]) {
    if (this.ended) throw Error('METER FINISHED')
    ch.forEach(check)
    const left = ch[0],
      right = ch[1] ?? left
    this.energy.push(ch)
    this.interpolate(ch, false)
    for (let i = 0; i < left.length; i++) {
      const a = left[i],
        b = right[i]
      this.left += a * a
      this.right += b * b
      this.product += a * b
      this.maximum = Math.max(this.maximum, Math.abs(a), Math.abs(b))
      if (Math.abs(a) >= 1) this.clips++
      if (ch[1] && Math.abs(b) >= 1) this.clips++
    }
    while (this.next < this.cursor + left.length) {
      const start = Math.max(0, this.next - this.cursor)
      for (let i = 0; i < 2048; i++)
        this.frame[i] = (left[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 2047))
      this.fft.realTransform(this.bins, this.frame)
      for (let i = 1; i < 1024; i++) {
        const band = Math.floor(
          (40 * Math.log((i * this.rate) / 2048 / 30)) / Math.log(this.rate / 60),
        )
        if (band >= 0 && band < 40)
          this.bands[band] = Math.max(
            this.bands[band],
            Math.hypot(this.bins[2 * i], this.bins[2 * i + 1]) / 512,
          )
      }
      this.next += this.step
    }
    this.cursor += left.length
  }
  read(gain = 1, clips?: number): Meter {
    if (!this.ended && this.previous)
      this.interpolate(
        this.previous.map(() => new Float32Array(0)),
        true,
      )
    this.ended = true
    const sum = this.left + this.right
    return {
      peak: meterDb(this.maximum * gain),
      truePeak: meterDb(this.maxPeak * gain),
      clips: clips ?? this.clips,
      lufs: this.energy.value(gain),
      spectrum: Array.from(this.bands, (v) => meterDb(v * gain)),
      correlation: Math.max(
        -1,
        Math.min(1, this.product / Math.sqrt(Math.max(this.left * this.right, 1e-24))),
      ),
      width: Math.sqrt(Math.max(0, sum - 2 * this.product) / Math.max(1e-24, 2 * sum)),
    }
  }
}
