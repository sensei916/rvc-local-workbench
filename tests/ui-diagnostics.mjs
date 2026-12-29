import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { folder, probes } from './ui-harness.mjs'
// Fixed single-frequency diagnostic signal with a gentle onset and release.
export function signal(rate = 40000, seconds = 2.2, hz = 220, name = '本机校准.wav') {
  const n = Math.round(rate * seconds)
  const b = Buffer.alloc(n * 2 + 44)
  b.write('RIFF', 0)
  b.writeUInt32LE(b.length - 8, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate * 2, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++)
    b.writeInt16LE(
      Math.round(
        6000 * Math.sin((i * 2 * Math.PI * hz) / rate) * Math.min(1, i / 800, (n - i) / 800),
      ),
      44 + 2 * i,
    )
  return { name, mimeType: 'audio/wav', buffer: b }
}
export const sha = (b) => createHash('sha256').update(b).digest('hex')
export async function install({ page, by, goto, idle }, rate = 40000, base = true) {
  assert.ok(probes, 'Run tests/fixtures.py first and set PROBES')
  await goto('models')
  await by('model-rate').selectOption(String(rate))
  await by('rights').check()
  const names = [
    ...(base ? ['rmvpe.onnx', 'hubert.onnx', 'Kim_Vocal_2.onnx'] : []),
    'probe.onnx',
    'retrieval.bin',
  ]
  await by('model-files').setInputFiles(
    names.map((k) => ({
      name: k === 'probe.onnx' ? '接口探针 ' + rate / 1000 + 'k.onnx' : k,
      mimeType: 'application/octet-stream',
      buffer: readFileSync(join(probes, k)),
    })),
  )
  await page
    .locator('.catalog .model-main')
    .filter({ hasText: '接口探针 ' + rate / 1000 + 'k' })
    .waitFor({ timeout: 25000 })
  await idle()
}
export async function receive({ page, by, idle }, key, prefix = 'desktop') {
  const button =
    key === 'project' ? by('project-export') : page.locator('[data-export=' + key + ']')
  const pending = page.waitForEvent('download', { timeout: 70000 })
  await button.click()
  const file = await pending
  const type = file.suggestedFilename().split('.').pop()
  const path = resolve(folder, prefix + '-' + key + '.' + type)
  await file.saveAs(path)
  const b = readFileSync(path)
  assert.ok(b.length > 40)
  await idle()
  return { path, bytes: b.length, hash: sha(b), type, b }
}
export function scanArchive(bytes) {
  const data = unzipSync(bytes)
  assert.ok(
    Object.keys(data).every((name) =>
      /^((audio|tracks|native)\/[a-z0-9_-]+\.wav|project\.json|tracks\.json|master\.wav|mix-\d+\.wav)$/.test(
        name,
      ),
    ),
  )
  if (data['project.json']) {
    const { session: s } = JSON.parse(new TextDecoder().decode(data['project.json']))
    for (const k of Object.keys(data).filter((k) => k.startsWith('audio/')))
      assert.equal(k, 'audio/' + sha(data[k]) + '.wav')
    return s
  }
  const manifest = JSON.parse(new TextDecoder().decode(data['tracks.json']))
  for (const f of manifest) {
    assert.equal(sha(data[f.file]), f.sha256)
    const head = Buffer.from(data[f.file])
    assert.equal(head.readUInt32LE(24), f.sampleRate)
    assert.equal(head.readUInt32LE(40) / head.readUInt16LE(32), f.frames)
  }
  return manifest
}
export function wav(bytes, { rate, channels, frames, bits }) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.readUInt32LE(24), rate)
  assert.equal(bytes.readUInt16LE(22), channels)
  assert.equal(bytes.readUInt16LE(34), bits)
  assert.equal(bytes.length, 44 + (frames * channels * bits) / 8)
  let peak = 0,
    clips = 0,
    jump = 0
  if (bits === 32) {
    for (let i = 44; i < bytes.length; i += 4) {
      const v = bytes.readFloatLE(i)
      assert.ok(Number.isFinite(v))
      if (Math.abs(v) >= 1) clips++
      if (i >= 44 + channels * 4)
        jump = Math.max(jump, Math.abs(v - bytes.readFloatLE(i - channels * 4)))
      peak = Math.max(peak, Math.abs(v))
    }
    assert.ok(peak > 0.001 && clips === 0)
  }
  return { rate, channels, frames, bits, ...(bits === 32 ? { peak, jump, clips } : {}) }
}
