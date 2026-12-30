// All input is synthesized using equations below. No recordings, melodies,
// text-to-speech, licensed material, or downloaded source files.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { unzipSync } from 'fflate'
import { runUi, folder } from './ui-harness.mjs'
import { signal, receive, sha, scanArchive, wav } from './ui-diagnostics.mjs'
const catalog = JSON.parse(readFileSync('src/engine/palette/catalog.json'))
const out = resolve(folder, 'calibration')
mkdirSync(out, { recursive: true })
const rate = 48000
const slot = rate * 2
const kinds = ['擦音', '齿音', '长音', '低音', '颤音', '呼吸', '快速音节', '静音', '大动态']
const file = signal(rate, kinds.length * 2, 0, '合成发声校准.wav')
const f = new Float64Array(slot)
const tau = 2 * Math.PI
let seed = 299838
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}
const fade = (t, a, b, k = 0.03) =>
  Math.sin((Math.PI / 2) * Math.max(0, Math.min(1, (t - a) / k, (b - t) / k))) ** 2
function vocal(phase, hz) {
  let y = 0
  for (let i = 1; i <= 48; i++) {
    const h = hz * i
    const resonance = (f, w) => Math.exp(-0.5 * ((h - f) / w) ** 2)
    y +=
      (Math.sin(phase * i + 0.04 * i * i) *
        (1 + 4 * resonance(640, 90) + 3 * resonance(1140, 112) + 2 * resonance(2700, 200))) /
      i ** 1.14
  }
  return y
}
for (let k = 0; k < kinds.length; k++) {
  let phase = 0,
    prev = 0,
    last = 0,
    lp = 0,
    lp2 = 0,
    peak = 0
  for (let i = 0; i < slot; i++) {
    const t = i / rate
    const hz = k === 3 ? 84 : k === 4 ? 192 * 2 ** ((0.4 * Math.sin(t * tau * 5.6)) / 12) : 192
    phase += (tau * hz) / rate
    const noise = (random() + random()) * 0.5,
      band = (noise - 2 * last + prev) * 0.45
    prev = last
    last = noise
    lp += 0.55 * (noise - lp)
    lp2 += 0.18 * (noise - lp2)
    const breath = (lp - lp2) * 1.4
    const body = vocal(phase, hz)
    let y = body
    if (k === 0) y = 0.65 * breath * fade(t, 0.1, 0.64) + 0.26 * body * fade(t, 0.58, 1.9)
    if (k === 1)
      y =
        0.46 * band * (fade(t, 0.12, 0.52) + fade(t, 1.45, 1.88)) + 0.21 * body * fade(t, 0.47, 1.5)
    if (k === 5) y = breath * (0.2 + 0.8 * Math.sin(t * Math.PI * 0.5) ** 2)
    if (k === 6)
      y =
        0.28 * body * fade(t % 0.143, 0.014, 0.124, 0.013) +
        0.17 * breath * fade(t % 0.143, 0.002, 0.035, 0.005)
    if (k === 7) y = 0
    if (k === 8) y = body * (0.004 + 0.996 * fade(t, 0.64, 1.23, 0.018))
    f[i] = y * fade(t, 0.08, 1.92)
    peak = Math.max(peak, Math.abs(f[i]))
  }
  for (let i = 0; i < slot; i++) {
    const value = peak
      ? Math.round((f[i] / peak) * 32760 * (k === 8 ? 0.86 : k === 5 ? 0.075 : 0.26))
      : 0
    file.buffer.writeInt16LE(value, 44 + 2 * (k * slot + i))
  }
}
const path = resolve(out, 'input.wav')
writeFileSync(path, file.buffer)
const report = await runUi(
  async (ctx) => {
    const { page, by, log, idle } = ctx
    log.source = { kinds, rate, frames: slot * kinds.length, slot, sha256: sha(file.buffer) }
    log.runs = []
    await by('audio-files').setInputFiles(path)
    await page.locator('.stats-strip').waitFor()
    await idle()
    for (const name of ['lumen', 'amber']) {
      const id = 'aurora-' + name
      await page.locator('[data-tone=' + id + ']').click()
      await by('approve-download').click()
      await page.locator('[data-tone=' + id + '][aria-pressed=true]').waitFor()
      await idle()
      if ((await page.locator('[data-input=song]').getAttribute('aria-pressed')) === 'true') {
        log.suggestion = 'mixed'
        assert(await by('quick-render').isDisabled())
        await by('use-dry-input').click()
      }
      assert.equal(await page.locator('[data-input=voice]').getAttribute('aria-pressed'), 'true')
      await by('quick-render').click()
      await by('delivery').waitFor({ timeout: 140000 })
      await idle()
      await by('delivery').click()
      const zipped = await receive(ctx, 'project', 'calibration-' + name)
      const project = scanArchive(zipped.b)
      const raw = project.bounce.raw.find((x) => x.voice === id)
      assert(raw)
      assert.equal(raw.provider, 'AFM1 · CPU FP32')
      const asset = Buffer.from(unzipSync(zipped.b)['audio/' + raw.vocal.id + '.wav'])
      assert.equal(sha(asset), raw.vocal.id)
      const check = wav(asset, { rate, channels: 1, frames: slot * kinds.length, bits: 32 })
      writeFileSync(resolve(out, name + '.wav'), asset)
      const master = await receive(ctx, 'wav', 'calibration-' + name)
      assert.equal(master.hash, project.bounce.master.id)
      const info = wav(master.b, { rate, channels: 2, frames: slot * kinds.length, bits: 32 })
      const item = {
        id,
        profileSha256: catalog[id].hash,
        provider: raw.provider,
        parameters: raw.parameters[id],
        native: { ...check, hash: raw.vocal.id },
        master: { ...info, hash: master.hash },
      }
      log.runs.push(item)
      console.log(id, item.native.hash, item.master.frames)
      await page.keyboard.press('Escape')
    }
    assert.notEqual(log.runs[0].native.hash, log.runs[1].native.hash)
  },
  { port: 4851 },
)
writeFileSync(resolve(out, 'signals.json'), JSON.stringify(report, null, 2) + '\n')
