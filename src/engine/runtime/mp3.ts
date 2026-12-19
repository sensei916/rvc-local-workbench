// MPEG Layer III frame count independent of Xing/VBRI duration tags.
export async function inspectMp3Duration(file: Blob, signal?: AbortSignal) {
  const prefix = new Uint8Array(await file.slice(0, 10).arrayBuffer())
  if (prefix.length < 10) return null
  let cursor = 0,
    rate = 0,
    samples = 0,
    frames = 0
  if (String.fromCharCode(...prefix.slice(0, 3)) === 'ID3') {
    if (prefix.slice(6).some((n) => n >= 128)) return null
    cursor =
      10 +
      prefix.slice(6).reduce((s, n) => s * 128 + n, 0) +
      (prefix[3] === 4 && prefix[5] & 16 ? 10 : 0)
  }
  const begin = cursor
  let block = new Uint8Array(0),
    base = 0
  while (cursor + 4 <= file.size) {
    signal?.throwIfAborted()
    if (base + block.length < cursor + 8) {
      base = cursor
      block = new Uint8Array(
        await file.slice(cursor, cursor + 262144).arrayBuffer(),
      )
    }
    const i = cursor - base,
      flags = block[i + 1],
      info = block[i + 2],
      version = (flags >> 3) & 3
    const hz =
      [44100, 48000, 32000][(info >> 2) & 3] /
      (version === 3 ? 1 : version === 2 ? 2 : 4)
    const kbps = (
      version === 3
        ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
        : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    )[info >> 4]
    if (
      block[i] !== 255 ||
      (flags & 230) !== 226 ||
      version === 1 ||
      !kbps ||
      !hz
    ) {
      if (!frames && cursor - begin < 65536) {
        cursor++
        continue
      }
      const tag = String.fromCharCode(...block.slice(i, i + 8))
      if (
        (tag.startsWith('TAG') && file.size - cursor === 128) ||
        (tag === 'APETAGEX' && file.size - cursor <= 65536)
      ) {
        cursor = file.size
        break
      }
      return null
    }
    if (rate && hz !== rate) return null
    rate = hz
    frames++
    const n = version === 3 ? 1152 : 576
    samples += n
    cursor += Math.floor((n * 125 * kbps) / hz) + ((info >> 1) & 1)
  }
  return frames >= 3 && cursor === file.size
    ? { duration: samples / rate, sampleRate: rate, frames }
    : null
}
