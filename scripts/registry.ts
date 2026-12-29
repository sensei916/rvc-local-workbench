import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import facts from '../src/facts.json'
import pins from '../src/engine/assets/publisher-pins.json'
import { publisherVoiceModels } from '../src/engine/assets/publisher-voice-models'
const approvedHistory: Record<string, string> = {
  arona: 'bf9a5293f3178734e40c5f9a5d9c1933434f7f9aff353c63bb277288fdc56e0e',
  hoshino: 'c72753b89ad18035827f8fc236c82722d6a4578bb8ec80ac353dfaa941c8635c',
  mika: 'ed88a9717474c866b5f30edae491f33a913ad3443640d079cf55ceb8b41063e4',
  ako: 'a0fc370bb8b8dff4a719109d533c3175dcac5b421067c7b5bb527f449a180295',
}
const missing = new Set(['miyako', 'mutsuki', 'rio'])
const voices = facts.map((row) => {
  const [id, zh, en, group, rate, index, encoder, center, noise, sha256, retrieval] = row as [
    string,
    string,
    string,
    string,
    number,
    number,
    string,
    number,
    number,
    string,
    string,
  ]
  const key = id + '.onnx',
    book = id + '/retrieval.bin'
  const [bytes, pin] = publisherVoiceModels[key]
  assert.equal(sha256, pin)
  const bookHash = retrieval || (pins.sha256 as Record<string, string>)[book]
  assert.match(bookHash, /^[0-9a-f]{64}$/)
  return {
    id,
    aliases: [id, zh, en],
    zh,
    en,
    group,
    rate,
    encoder,
    defaultIndex: index,
    referenceHz: center || null,
    noise,
    revision: 'catalog-v23/' + sha256,
    network: { key, sha256, bytes },
    index: {
      key: book,
      sha256: bookHash,
      bytes: (pins.bytes as Record<string, number>)[book] ?? null,
      format: 'PPRI-1',
      pin: retrieval ? 'publisher' : 'measured-2026-12-20',
    },
    dependencies: ['rmvpe.onnx', encoder],
    songDependency: 'Kim_Vocal_2.onnx',
    source: pins.source,
    catalog: pins.publisherCatalog,
    availability: {
      asOf: '2026-12-20',
      historical: missing.has(id) ? 'missing-parts' : 'complete',
      current: 'unchecked',
    },
    rights: { state: 'pending', weights: null, training: null, voice: null, redistribute: false },
    history:
      approvedHistory[id] === sha256
        ? [
            {
              provider: 'Chromium / WASM',
              rate,
              sha256,
              algorithm: 'catalog-v23 / 400+40+100 frames',
              evidence: 'docs/beginner-downloads.md',
              auditionReviewed: false,
            },
          ]
        : [],
    preview: null,
    verifiedRangeHz: null,
    scenes: ['voice', 'song', 'chorus'],
  }
})
assert.equal(voices.length, 61)
assert.equal(new Set(voices.map((x) => x.id)).size, 61)
const doc = { schemaVersion: 2, sourceVersion: 23, entries: voices }
const body = JSON.stringify(doc, null, 2) + '\n'
const path = 'src/engine/assets/models.json'
if (process.argv.includes('--check')) assert.equal(readFileSync(path, 'utf8'), body)
else writeFileSync(path, body)
console.log(
  'registry',
  voices.length,
  'exact historical revisions',
  voices.filter((v) => v.history.length).length,
  'missing',
  voices.filter((v) => v.availability.historical === 'missing-parts').length,
  'network grants 0',
)
