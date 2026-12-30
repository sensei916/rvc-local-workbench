import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {
  registerPermits,
  rightsSnapshot,
  chooseAccess,
  revokePermits,
  type Permit,
} from '../src/engine/assets/authorization'
const key = 'hubert.onnx',
  digest = '7'.repeat(64),
  urls = ['https://fixture-a.invalid/test/', 'https://fixture-b.invalid/test/']
const permits: Permit[] = urls.map((source, i) => ({
  key,
  sha256: digest,
  bytes: 161,
  source,
  profile: 'private-base',
  license: 'Original contract test ' + i,
}))

test('same approved digest on two hosts stays independently addressable across reloads', async () => {
  await registerPermits(permits)
  await registerPermits(permits)
  const state = await rightsSnapshot()
  const access = chooseAccess([key], [], {}, [...urls, 'https://not-authorized.invalid/'], state)
  assert.deepEqual(access.sources, urls)
  assert.equal(state.permits.length, 2)
  assert.deepEqual(new Set(access.licenses), new Set(permits.map((x) => x.license)))
  await revokePermits()
  assert.throws(() => chooseAccess([key], [], {}, urls, { ...state, permits: [] }), /LICENSE/)
})
test('conflicting size claims for a pinned private model cannot authorize requests', () => {
  const snapshot = {
    permits: [permits[0], { ...permits[1], bytes: 80 }],
    yes: new Set<string>(),
    active: new Map<string, string>(),
    runs: new Set<string>(),
  }
  assert.throws(() => chooseAccess([key], [], {}, urls, snapshot), /AMBIGUOUS PRIVATE PROFILE/)
})
