import FFT from 'fft.js'
import { check, cosine, type PCM } from './dsp'
// Cooley-Tukey factorization 7680 = 15 x 512, with a direct 15-point stage.
const N = 7680,
  B = 3072,
  T = 256,
  H = 1024,
  L = H * (T - 1)
const cos = Float64Array.from({ length: N }, (_, i) =>
    Math.cos((2 * Math.PI * i) / N),
  ),
  sin = cos.map((_, i) => Math.sin((2 * Math.PI * i) / N)),
  hann = cos.map((v) => (1 - v) / 2)
const fft = new FFT(512)
export function mdxFFT(src: Float64Array, dst: Float64Array, inverse = false) {
  const tmp = new Float64Array(2 * N),
    a = tmp.subarray(0, 1024)
  const buff = new Float64Array(1024)
  for (let r = 0; r < 15; r++) {
    for (let j = 0; j < 512; j++) {
      const k = 2 * (j * 15 + r)
      buff[j * 2] = src[k]
      buff[j * 2 + 1] = (inverse ? -1 : 1) * src[k + 1]
    }
    fft.transform(tmp.subarray(r * a.length, (r + 1) * a.length), buff)
  }
  for (let f = 0; f < (inverse ? N : B); f++) {
    let re = 0,
      im = 0
    for (let r = 0; r < 15; r++) {
      const k = 2 * (512 * r + (f % 512)),
        j = (r * f) % N
      re += tmp[k] * cos[j] + tmp[k + 1] * sin[j]
      im += tmp[k + 1] * cos[j] - tmp[k] * sin[j]
    }
    dst[f * 2] = inverse ? re / N : re
    dst[f * 2 + 1] = inverse ? -im / N : im
  }
}
export async function separate(
  x: PCM[],
  run: (a: PCM, dims: number[]) => Promise<PCM>,
  notify: (p: number) => void,
) {
  const size = x[0].length,
    stereo = [x[0], x[1] ?? x[0]],
    voices = stereo.map(() => new Float32Array(size))
  const span = L - N,
    blend = 14112,
    step = span - blend,
    w = new Float64Array(L + N)
  for (let t = 0; t < T; t++)
    for (let i = 0; i < N; i++) w[t * H + i] += hann[i] ** 2
  let a = new Float64Array(N * 2),
    b = a.slice()
  for (let start = 0; start < size; start += step) {
    const spec = new Float32Array(4 * B * T)
    for (let c = 0; c < 2; c++)
      for (let t = 0; t < T; t++) {
        for (let j = 0; j < N; j++) {
          let k = Math.abs(t * H + j - N / 2)
          if (k >= L) k = 2 * L - k - 2
          a[j * 2] = (stereo[c][start - N / 2 + k] ?? 0) * hann[j]
          a[j * 2 + 1] = 0
        }
        mdxFFT(a, b)
        for (let f = 0; f < B; f++) {
          const id = (2 * c * B + f) * T + t
          spec[id] = b[f * 2]
          spec[id + B * T] = b[f * 2 + 1]
        }
      }
    const pred = check(await run(spec, [1, 4, B, T]))
    if (pred.length !== spec.length) throw Error('MDX')
    for (let c = 0; c < 2; c++) {
      const out = new Float64Array(w.length)
      for (let t = 0; t < T; t++) {
        a.fill(0)
        for (let f = 0; f < B; f++) {
          let id = (2 * c * B + f) * T + t
          a[2 * f] = pred[id]
          a[2 * f + 1] = pred[id + B * T]
          if (f) {
            a[2 * (N - f)] = a[2 * f]
            a[2 * (N - f) + 1] = -a[2 * f + 1]
          }
        }
        mdxFFT(a, b, true)
        for (let j = 0; j < N; j++) out[t * H + j] += b[2 * j] * hann[j]
      }
      for (let j = 0; j < span && j + start < size; j++) {
        const t = start ? cosine((j + 1) / (blend + 1)) : 1
        voices[c][j + start] =
          voices[c][j + start] * (1 - t) + (out[j + N] / w[j + N]) * 1.009 * t
      }
    }
    notify(Math.min(1, (start + span) / size))
    if (start + span >= size) break
  }
  return {
    voices,
    back: stereo.map((v, k) => check(v.map((s, i) => s - voices[k][i]))),
  }
}
