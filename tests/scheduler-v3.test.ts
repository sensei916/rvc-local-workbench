import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JobSchedulerV3, pressureNotice } from '../src/jobs/scheduler'
import { events, run } from '../src/engine/runtime/worker'
test('prioritize interactive work before the next background item and cancel queued operations', async () => {
  const q = new JobSchedulerV3(1),
    log: number[] = []
  let next!: () => void
  const a = q.schedule(1, undefined, async () => {
    log.push(1)
    await new Promise<void>((r) => (next = r))
  })
  const b = q.schedule(1, undefined, async () => log.push(2))
  const controller = new AbortController()
  const c = q.schedule(4, controller.signal, async () => log.push(3))
  const d = q.schedule(3, undefined, async () => log.push(4))
  controller.abort()
  await assert.rejects(c, /abort/i)
  next()
  await Promise.all([a, b, d])
  assert.deepEqual(log, [1, 4, 2])
})
test('watchdog disposes stale or crashed workers and permits a new render', async () => {
  let destroyed = 0
  class Probe {
    onmessage?: Function
    onerror?: Function
    postMessage(j: { action: string }) {
      if (j.action === 'fail')
        queueMicrotask(() => this.onerror?.({ message: 'engine lost', preventDefault() {} }))
      if (j.action === 'pass') queueMicrotask(() => this.onmessage?.({ data: { result: 710 } }))
    }
    terminate() {
      destroyed++
    }
  }
  const g = globalThis as any
  const old = g.Worker
  g.Worker = Probe
  g.document = { baseURI: 'https://example.invalid/studio-3/', visibilityState: 'hidden' }
  try {
    await assert.rejects(run({ kind: 'studio', action: 'fail' }, events({})), /engine lost/)
    await assert.rejects(
      run({ kind: 'studio', action: 'hang', watchdogMs: 20 }, events({})),
      /WORKER TIMEOUT/,
    )
    assert.equal(await run({ kind: 'studio', action: 'pass' }, events({})), 710)
    assert.equal(destroyed, 3)
  } finally {
    g.Worker = old
    delete g.document
  }
})

test('quota and memory failures pause the queue with different recovery instructions', () => {
  assert.equal(
    pressureNotice(new DOMException('storage full', 'QuotaExceededError')),
    'QUEUE STORAGE FULL',
  )
  assert.equal(pressureNotice(Error('ENOSPC')), 'QUEUE STORAGE FULL')
  assert.equal(pressureNotice(new RangeError('Array buffer allocation failed')), 'QUEUE MEMORY')
  assert.equal(pressureNotice('MIX MEMORY'), 'QUEUE MEMORY')
  assert.equal(pressureNotice('WORKER LOST'), undefined)
  assert.equal(pressureNotice('SHA-256'), undefined)
})
