import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { wav } from '../src/engine/mix/wave'
import { flac } from '../src/engine/mix/flac'
const installed = spawnSync('ffmpeg', ['-version']).status === 0
test(
  'FLAC frames decode to exactly the PCM24 export at 32 / 40 / 48 / 96 kHz',
  { skip: !installed },
  async () => {
    for (const [rate, n, channels] of [
      [32000, 4097, 1],
      [40000, 3 * 4096 + 17, 2],
      [48000, 4096 * 132 + 303, 2],
      [96000, 6057, 1],
    ]) {
      const track = {
        rate,
        channels: Array.from({ length: channels }, (_, c) =>
          Float32Array.from({ length: n }, (_, i) =>
            i < 4500
              ? 0.12 * Math.sin((2 * Math.PI * 220 * i) / rate)
              : i < 5000
                ? 0
                : Math.sin((i + 1) * (i + c + 17)),
          ),
        ),
      }
      const pcm = Buffer.from(await wav(track, 24).arrayBuffer()).subarray(44)
      const lossless = Buffer.from(await flac(track, () => {}).arrayBuffer())
      const decoded = spawnSync(
        'ffmpeg',
        ['-v', 'error', '-xerror', '-i', 'pipe:0', '-f', 's24le', 'pipe:1'],
        { input: lossless, maxBuffer: 10 * 1024 * 1024 },
      )
      assert.equal(decoded.status, 0, decoded.stderr.toString())
      assert.equal(decoded.stdout.length, pcm.length)
      assert.ok(decoded.stdout.equals(pcm), String(rate))
    }
  },
)
