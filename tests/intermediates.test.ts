import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { memo, fingerprint } from '../src/engine/runtime/intermediates'
import { SessionPool } from '../src/engine/runtime/session-pool'
import { studioDB, clearFeatures } from '../src/projects/store'
import { pinRevisions, graph } from '../src/jobs/core'
import { newProject, addSource, change, type Source } from '../src/timeline/model'
import type { VoiceStudioAdapter } from '../src/contracts/engine'
test('Memo keys distinguish PCM, configured rate, graph and backend. Corrupt hits cannot replace a valid computation', async () => {
  await clearFeatures()
  const x = Float32Array.of(0.125, 0.5, 1),
    y = x.slice()
  let count = 0
  async function read(input = x, rate = 40000, model = 'abc', provider = 'wasm') {
    return memo('test', [await fingerprint(input), rate, model, provider], async () => {
      count++
      return Float32Array.of(count)
    })
  }
  assert.equal((await read())[0], 1)
  assert.equal((await read(y))[0], 1)
  y[0] += 0.01
  assert.equal((await read(y))[0], 2)
  assert.equal((await read(x, 48000))[0], 3)
  assert.equal((await read(x, 40000, 'def'))[0], 4)
  assert.equal((await read(x, 40000, 'abc', 'gpu'))[0], 5)
  const db = await studioDB()
  for (const k of await db.getAllKeys('cache')) {
    const saved = await db.get('cache', k)
    saved.value[0] += 1
    await db.put('cache', saved, k)
  }
  assert.equal((await read())[0], 6)
  await clearFeatures()
})
test('A leased session outlives a nested lease. Errors dispose handles, LRU drops unused revisions', async () => {
  const pool = new SessionPool<{ id: string; release(): Promise<void> }>(2, 200)
  const log: string[] = []
  const run = (id: string, fn: () => Promise<void> = async () => {}) =>
    pool.use(
      id,
      80,
      async () => {
        log.push('+' + id)
        return {
          id,
          release: async () => {
            log.push('-' + id)
          },
        }
      },
      fn,
    )
  await run('a')
  await run('b')
  await run('a')
  await run('c')
  assert.deepEqual(log, ['+a', '+b', '-b', '+c'])
  await run('a', () => run('d'))
  assert.equal(log.at(-2), '-c')
  await assert.rejects(
    run('d', async () => {
      throw Error('INFERENCE')
    }),
  )
  assert.equal(log.at(-1), '-d')
  await pool.clear()
  assert.equal(log.at(-1), '-a')
})
test('An imported project refuses a changed dependency until its voice is explicitly selected again', async () => {
  const p = newProject('Probe')
  const s: Source = {
    id: '2'.repeat(64),
    rate: 40000,
    channels: 1,
    created: 0,
    length: 421,
    name: 'Signal',
    kind: 'signal',
  }
  addSource(p, s, 'lead', 'voice')
  const fake = (rev: string) => ({ getAccessRevision: async () => rev }) as VoiceStudioAdapter
  const locked = await pinRevisions(fake('revision-a'), p)
  assert.equal(p.tracks[0].clips[0].binding, undefined)
  await assert.rejects(pinRevisions(fake('revision-b'), locked), /STALE REVISION/)
  const reselect = change(locked, (d) => {
    delete d.tracks[0].clips[0].binding
  })
  assert.equal(
    (await pinRevisions(fake('revision-b'), reselect)).tracks[0].clips[0].binding,
    'revision-b',
  )
})
test('Checkpoints record only completed nodes and the graph refuses cycles', async () => {
  const log: string[] = [],
    ac = new AbortController()
  const list = [
    { id: 'a', depends: [], execute: async () => {} },
    {
      id: 'b',
      depends: ['a'],
      execute: async () => {
        ac.abort()
      },
    },
  ]
  await assert.rejects(
    graph(
      list,
      async (id) => {
        log.push(id)
      },
      ac.signal,
    ),
    { name: 'AbortError' },
  )
  assert.deepEqual(log, ['a'])
  await assert.rejects(graph([{ ...list[0], depends: ['a'] }]), /CYCLE/)
})
