import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DeviceGuard } from '../src/engine/runtime/device'
test('device loss between dispatch and readback invalidates GPU output and future leases', async () => {
  const guard = new DeviceGuard()
  let lose!: (v: unknown) => void
  const d = { lost: new Promise<unknown>((r) => (lose = r)) }
  assert.equal(await guard.checked(d, async () => 42), 42)
  await assert.rejects(
    guard.checked(d, async () => {
      lose('hot unplug')
      await Promise.resolve()
      return 43
    }),
    /DEVICE LOST/,
  )
  let ran = false
  await assert.rejects(
    guard.checked(d, async () => {
      ran = true
      return 44
    }),
    /DEVICE LOST/,
  )
  assert(!ran)
  const fresh = new DeviceGuard()
  assert.equal(await fresh.checked({ lost: new Promise(() => {}) }, async () => 50), 50)
})
test('unsupported operator does not quarantine the entire adapter, terminal error does', async () => {
  const g = new DeviceGuard()
  g.note(Error('Unsupported operator'))
  assert(!g.lost)
  await assert.rejects(
    g.checked(undefined, async () => 3),
    /DEVICE MISSING/,
  )
  g.note(Error('GPUDevice was lost'))
  assert(g.lost)
})
