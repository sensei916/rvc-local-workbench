import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { strToU8, zipSync } from 'fflate'
import {
  chooseAccess,
  validatePermit,
  rightsSnapshot,
  attest,
  catalog,
  signature,
} from '../src/engine/assets/authorization'
import { checkedZip } from '../src/engine/assets/zip'
import { approvedPlan, importModels, clear, voices, cacheInfo } from '../src/engine/store'
import { simd } from '../src/engine/runtime/capabilities'
const hash = '3'.repeat(64),
  key = 'rmvpe.onnx',
  source = 'https://authorized.example/'
test('v2 registry is precise and no unknown resource emits any network request', async () => {
  assert.equal(catalog.size, 61)
  assert.equal([...catalog.values()].filter((v) => v.history.length).length, 4)
  assert.equal(
    [...catalog.values()].filter((v) => v.availability.historical === 'missing-parts').length,
    3,
  )
  assert([...catalog.values()].every((v) => v.rights.state === 'pending' && !v.rights.redistribute))
  let hits = 0
  const orig = globalThis.fetch
  globalThis.fetch = async () => {
    hits++
    throw Error('UNEXPECTED NETWORK')
  }
  try {
    await assert.rejects(approvedPlan([key], [source]), /LICENSE PENDING/)
    assert.equal(hits, 0)
  } finally {
    globalThis.fetch = orig
  }
  assert.equal(simd(), true)
})
test('exact source, local grant, profile binding, offline policy and digest changes', async () => {
  Object.defineProperty(globalThis, 'location', {
    value: new URL('http://localhost:4173/studio-next/'),
    configurable: true,
  })
  try {
    const permit = { key, source, sha256: hash, license: 'Owner supplied test contract' }
    const state = await rightsSnapshot()
    assert.throws(() => validatePermit({ ...permit, source: 'http://remote.example/' }))
    assert.throws(
      () => chooseAccess([key], [], { [key]: hash }, [], state, [permit]),
      /LOCAL MODELS MISSING/,
    )
    assert.throws(
      () => chooseAccess([key], [], { [key]: hash }, ['https://wrong.example/'], state, [permit]),
      /UNAPPROVED SOURCE/,
    )
    assert.throws(
      () => chooseAccess([key], [], { [key]: '1'.repeat(64) }, [source], state, [permit]),
      /LICENSE PENDING/,
    )
    const a = chooseAccess([key, key], [], { [key]: hash }, [source], state, [permit])
    assert.deepEqual(a.needed, [key])
    assert.equal(a.sources[0], source)
    const item = { key: 'private/' + hash + '/' + key, hash, size: 555, logical: key }
    await attest([item])
    const next = await rightsSnapshot()
    const local = chooseAccess([key], [item], { [key]: '2'.repeat(64) }, [], next)
    assert.equal(local.cachedBytes, 555)
    assert.deepEqual(local.needed, [])
    assert.equal(signature(a), signature(local))
    assert.throws(
      () => chooseAccess([key], [{ ...item, hash: '2'.repeat(64) }], {}, [], next),
      /RIGHTS REQUIRED/,
    )
  } finally {
    await clear()
    Reflect.deleteProperty(globalThis, 'location')
  }
})
test('ZIP directory, CRC, traversal, limit, ONNX and unknown extensions fail closed', async () => {
  const cap = { files: 2, bytes: 12000, allow: (s: string) => (s === 'voice.json' ? 8192 : 0) }
  const valid = zipSync({ 'voice.json': strToU8('{"name":"A"}') }, { level: 0 })
  assert(checkedZip(valid, cap)['voice.json'])
  const corrupt = valid.slice()
  corrupt[42] ^= 1
  assert.throws(() => checkedZip(corrupt, cap), /CRC/)
  assert.throws(() => checkedZip(zipSync({ '../voice.json': strToU8('bad') }), cap), /PATH/)
  assert.throws(() => checkedZip(zipSync({ 'voice.json': new Uint8Array(8193) }), cap), /SIZE/)
  await assert.rejects(
    importModels([new File(['bad'], 'rmvpe.onnx')], voices[0], 40000, 'hubert.onnx', true),
    /RIGHTS REQUIRED/,
  )
  await assert.rejects(
    importModels([new File(['bad'], 'rmvpe.onnx')], voices[0], 40000, 'hubert.onnx', true, true),
    /ONNX/,
  )
  await assert.rejects(
    importModels([new File(['bad'], 'voice.pth')], voices[0], 40000, 'hubert.onnx', true, true),
    /MODEL FILES/,
  )
  assert.equal((await cacheInfo()).items.length, 0)
})
