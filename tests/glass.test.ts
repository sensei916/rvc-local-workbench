import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

// Git blob IDs at bilalgursen/liquid-glass@eb79ea775ff7f099145a2731c4468dc756337fbf. The MIT license was copied from its root.
const pinned = {
  'src/components/liquid-glass/glass-gather.ts':
    'ac5262baa676141dae9207599987ce58ecc2354b',
  'src/components/liquid-glass/glass-wave-model.ts':
    'c67260b61fd45da787ac2f9bda894f0f5496272a',
  'src/components/liquid-glass/glass-wave-renderer.ts':
    '5a1dbbc68f630413d73aea8fad21950a5ceda2bc',
  'src/components/liquid-glass/glass-sweep.ts':
    '769c2fdb4e28a5406e9e3ac345b199f4104b8b00',
  'src/components/liquid-glass/dom-snapshot.ts':
    '4821d201158fb105777c220c40dabd21c7c75215',
  'src/components/liquid-glass/glass-action-button.tsx':
    '69229e42938065e7ce781dfffa28137796dab9cb',
  'src/components/liquid-glass/glass-lens.tsx':
    'ea9d2562a94ba309a80366dcbdfa9003d447a6a8',
  'src/components/liquid-glass/glass-card.tsx':
    'bba543f616c83c5b87cd221e4b141b61980e7dd8',
  'src/components/liquid-glass/glass-slide-to-confirm.tsx':
    'c955c15a19dcf5db72af421248588bb436f831ff',
  'src/components/liquid-glass/glass-layer.tsx':
    '649c118763c2e0986718508c9b0995f684431dca',
  'src/components/liquid-glass/engine.ts':
    'c2ce33a4d0cd8c2f3ffbc2048888c16dba810118',
  'src/components/liquid-glass/LICENSE':
    '5ebf61bea63c5331eace3da26f68300aedfcf5bf',
}
test('Liquid Glass upstream sources and MIT notice are byte-identical', () => {
  for (const [file, hash] of Object.entries(pinned)) {
    const data = readFileSync(file)
    const actual = createHash('sha1')
      .update('blob ' + data.length + '\0')
      .update(data)
      .digest('hex')
    assert.equal(actual, hash, file)
  }
})
