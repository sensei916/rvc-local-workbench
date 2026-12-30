import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addSource, newProject } from '../src/timeline/model'
import { renderTimeline } from '../src/engine/mix/render'
import { explain } from '../src/studio/local'
import { pressureNotice } from '../src/jobs/scheduler'

function arrangement() {
  const p = newProject('10 minute budget')
  addSource(p, {
    name: 'metadata-only.wav',
    rate: 48000,
    channels: 1,
    length: 600 * 48000,
    created: 1,
    id: '1'.repeat(64),
    kind: 'input',
  })
  p.master.rate = 192000
  return p
}

test('a hard stereo duration limit explains the frame ceiling without blaming device memory', async () => {
  const p = arrangement()
  const original = structuredClone(p)
  let touched = 0
  await assert.rejects(
    renderTimeline(p, {}, () => touched++),
    (e) => {
      const hint = explain(e, (zh) => zh)
      assert.match(hint, /9600 万帧/)
      assert.doesNotMatch(hint, /内存不足/)
      assert.equal(pressureNotice(e), undefined)
      return true
    },
  )
  assert.deepEqual(p, original)
  assert.equal(touched, 0)
})

import { mixBudget, requireOutputSize } from '../src/projects/budget'
import { renderProject } from '../src/jobs/graph'
import type { VoiceStudioAdapter } from '../src/contracts/engine'

test('limits stop work before device or model I/O and never lower a rate', async () => {
  const p = arrangement()
  p.tracks[0].clips[0].voice = 'aurora-lumen'
  const calls: string[] = []
  const e = {
    async listModels() {
      return [{ id: 'aurora-lumen', rate: 48000 }]
    },
    async inspectProjectAssets() {
      calls.push('resources')
    },
    getCapabilities() {
      calls.push('caps')
      return {}
    },
  } as unknown as VoiceStudioAdapter
  await assert.rejects(renderProject(e, p, { approve: async () => true }), /MIX FRAME LIMIT/)
  assert.deepEqual(calls, [])
  assert.equal(p.master.rate, 192000)
  assert.doesNotThrow(() => requireOutputSize(96000000))
  assert.throws(() => requireOutputSize(96000001), /MIX FRAME LIMIT/)
})
test('space planning counts only audible tracks and the shared send bus, with a separate master clock', () => {
  const p = arrangement()
  p.master.rate = 0
  p.tracks[0].send = 0
  const info = mixBudget(p, [])!
  assert.deepEqual(info, {
    rate: 48000,
    frames: 28800000,
    files: 3,
    bytes: 3 * (44 + 28800000 * 8),
    exceeds: false,
  })
  p.tracks[0].send = 0.1
  assert.equal(mixBudget(p, [])!.files, 4)
  p.tracks[0].clips[0].voice = 'user'
  assert.equal(mixBudget(p, []), undefined)
  assert.equal(mixBudget(p, [{ id: 'user', rate: 40000 }])!.frames, 24000000)
  p.tracks[0].mute = true
  assert.equal(mixBudget(p, []), undefined)
})
