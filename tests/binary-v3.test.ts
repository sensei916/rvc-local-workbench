import { test } from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { isBinary, nativeBinary, restoreBinary, storeBinary } from '../src/projects/binary'
import { verifiedBlob, writeBlob, shaBlob } from '../src/projects/files'
import { studioDB } from '../src/projects/database'
import {
  keepDownloadParts,
  readDownloadPart,
  forgetDownloadParts,
} from '../src/engine/assets/download-cache'

test('failed Blob capability probe keeps PCM, model chunks and old Blob records readable', async () => {
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
    if (value instanceof Blob) throw new DOMException('Blob not supported', 'DataCloneError')
    return put.call(this, value, key)
  }
  try {
    assert.equal(await nativeBinary(), false)
    const data = Uint8Array.from({ length: 131385 }, (_, i) => (i * 47 + 17) % 256)
    const blob = new Blob([data], { type: 'audio/wav' })
    const value = await storeBinary(blob)
    assert(!(value instanceof Blob))
    assert(isBinary(value))
    assert.equal(restoreBinary(blob), blob)
    assert.equal(restoreBinary(value)?.type, 'audio/wav')
    assert.equal(restoreBinary({ ...value, size: data.length + 1 }), undefined)
    await assert.rejects(storeBinary(blob, new ArrayBuffer(4)), /BINARY LENGTH/)
    const id = await shaBlob(blob)
    await writeBlob(blob, id, true)
    const db = await studioDB()
    const saved = await db.get('assets', id)
    assert.equal(saved.kind, 'vela.binary.v1')
    assert.equal((await db.get('index', id)).storage, 'indexeddb')
    assert.deepEqual(await db.getAllKeys('scratch'), [])
    assert.deepEqual(await (await verifiedBlob(id)).arrayBuffer(), data.buffer)
    await keepDownloadParts([{ key: id, data: blob }])
    assert.deepEqual(await (await readDownloadPart(id))!.arrayBuffer(), data.buffer)
    await forgetDownloadParts([id])
    assert.equal(await readDownloadPart(id), undefined)
    new Uint8Array(saved.data)[5] ^= 1
    await db.put('assets', saved, id)
    await assert.rejects(verifiedBlob(id), /ASSET SHA-256/)
  } finally {
    IDBObjectStore.prototype.put = put
  }
})
