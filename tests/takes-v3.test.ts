import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { TakeWriter, interruptedTakes, discardTake, recoverTake } from '../src/projects/takes'
import { ChunkedPCMStore } from '../src/projects/pcm'
import { studioDB } from '../src/projects/database'

test('take journal survives variable packets, validates hashes, keeps source after attachment', async () => {
  const input = Float32Array.from({ length: 185499 }, (_, i) => Math.cos(i * 0.031) * 0.5)
  const errors: unknown[] = []
  const take = await TakeWriter.open(48000, (e) => errors.push(e))
  for (let n = 0; n < input.length; n += 4096) {
    take.append(input.subarray(n, n + 4096))
    if (n % 32768 === 0) {
      take.flush()
      await new Promise((done) => setTimeout(done, 4))
    }
  }
  assert.deepEqual(await interruptedTakes(), [])
  const rec = await take.finish()
  assert(rec)
  assert.equal(rec.frames, input.length)
  assert.equal((await interruptedTakes()).length, 1)
  const asset = await recoverTake(rec.key, 'original')
  const got = await ChunkedPCMStore.open(asset)
  assert.equal(asset.kind, 'recording')
  assert.deepEqual((await got.read()).channels[0], input)
  const db = await studioDB(),
    k = 'take-pcm/' + rec.key + '/2'
  const saved = await db.get('scratch', k)
  saved.data[0] = 0.987
  await db.put('scratch', saved, k)
  await assert.rejects(recoverTake(rec.key, 'damaged'), /TAKE CHECKSUM/)
  assert.equal((await interruptedTakes()).length, 1)
  await discardTake(rec.key)
  assert.deepEqual(await db.getAllKeys('scratch'), [])
  assert.equal((await ChunkedPCMStore.open(asset)).source.length, input.length)
  assert.deepEqual(errors, [])
})
test('discard removes only its take, empty takes and invalid keys cannot replace a good file', async () => {
  const one = await TakeWriter.open(44100, () => {}),
    two = await TakeWriter.open(44100, () => {})
  one.append(new Float32Array(301))
  two.append(new Float32Array(4100))
  const saved = await one.finish()
  assert(saved)
  await two.finish(true)
  assert.equal((await interruptedTakes()).length, 1)
  await assert.rejects(discardTake(''), /TAKE KEY/)
  await assert.rejects((await TakeWriter.open(48000, () => {})).finish(), /TAKE EMPTY/)
  await discardTake(saved.key)
  assert.deepEqual(await interruptedTakes(), [])
})
test('excess write backlog stops capture instead of retaining unlimited microphone data', async () => {
  const errors: string[] = []
  const take = await TakeWriter.open(96000, (e) => errors.push(String(e)))
  for (let i = 0; i < 80; i++) take.append(new Float32Array(16384))
  assert.equal(errors.length, 1)
  assert.match(errors[0], /TAKE SLOW/)
  assert(take.length < 250000)
  await assert.rejects(take.finish(), /TAKE SLOW/)
  for (const saved of await interruptedTakes()) await discardTake(saved.key)
})
