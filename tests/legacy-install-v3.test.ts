import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { canLegacyInstall, legacyInstallOffer } from '../src/engine/assets/legacy-install'
import { voices, pinned } from '../src/engine/store'
import { allPermits, chooseAccess, type RightsSnapshot } from '../src/engine/assets/authorization'
import { defaultMirrors } from '../src/engine/assets/download'
const empty: RightsSnapshot = {yes:new Set(),active:new Map(),runs:new Set(),permits:[]}
test('61 exact historical revisions have a click-to-confirm offer, without any bundled grant',async()=>{
  assert.equal(voices.length,61)
  assert.deepEqual(await allPermits(),[])
  for (const x of voices) {
    const v={...x,cached:false}
    assert(canLegacyInstall(v))
    const offer=legacyInstallOffer(v,[])
    assert.deepEqual(offer.sources,defaultMirrors)
    assert(offer.dryKeys.includes(x.id+'.onnx'))
    assert(offer.dryKeys.includes(x.id+'/retrieval.bin'))
    assert.throws(()=>chooseAccess(offer.dryKeys,[],pinned,offer.sources,empty),/LICENSE PENDING/)
    assert.deepEqual(new Set(offer.permits.map(p=>p.key)),new Set([...offer.dryKeys,'Kim_Vocal_2.onnx']))
    assert(offer.permits.every(p=>p.sha256===pinned[p.key]))
    assert(offer.plan.licenses!.some(x=>x.includes('本人')))
    assert(!canLegacyInstall({...v,hash:'0'.repeat(64)}))
  }
  assert.deepEqual(await allPermits(),[])
})
test('only exact cached bytes are included in the local rights offer',()=>{
 const v={...voices[0],cached:true}, key=v.id+'.onnx'
 const offer=legacyInstallOffer(v,[{key,hash:v.hash,size:10,authorized:false},{key:'other.onnx',hash:'0'.repeat(64),size:5}])
 assert.deepEqual(offer.cachedKeys,[key])
 assert(!offer.plan.keys.includes(key))
 assert.equal(offer.plan.cachedBytes,10)
 assert.deepEqual(legacyInstallOffer(v,[{key,hash:'0'.repeat(64),size:10}]).cachedKeys,[])
})
