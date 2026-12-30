import type { Voice, ModelSpec } from '../contracts/engine'
import sizes from './assets/sizes.json'
import { catalog } from './assets/authorization'
import { definition, isPalette } from './palette/registry'

export function fetchSchema(v: Voice): ModelSpec {
  if (isPalette(v.id)) {
    const spec = definition(v.id)
    return {
      engine: 'AFM1',
      revision: v.hash,
      nativeRate: 48000,
      encoder: '64 mel bands',
      pitch: 'STFT',
      dynamicFrames: true,
      inputs: ['mono float32 · 48 kHz', '64 logarithmic band energies'],
      outputs: ['64 gain deltas', 'mono float32 · 48 kHz'],
      retrieval: 0,
      precision: 'FP32',
      backends: ['CPU'],
      licenses: ['Project-original numeric coefficients · synthetic formants'],
      bytes: spec.bytes,
      parts: spec.pieces,
      conditional: ['dry input'],
      estimateMiB: 64,
    }
  }
  const entry = catalog.get(v.id)
  return {
    engine: 'RVC',
    revision: v.hash,
    nativeRate: v.rate,
    encoder: v.encoder,
    pitch: 'RMVPE',
    dynamicFrames: 'inspect',
    inputs: [
      'phone',
      'phone_lengths',
      'pitch',
      'pitchf',
      'ds',
      'rnd',
      'source_excitation (profile)',
    ],
    outputs: ['mono float32'],
    retrieval: v.encoder === 'hubert-v1.onnx' ? 256 : 768,
    precision: 'FP32',
    backends: ['WASM SIMD', 'WebGPU (operator-dependent)'],
    licenses: [v.status?.rights === 'personal' ? 'local attestation' : 'pending'],
    bytes: entry?.network.bytes,
    parts: sizes[v.id as keyof typeof sizes]?.pieces,
    conditional: ['PPRI', 'RMVPE', v.encoder, 'Kim_Vocal_2 (song only)'],
    estimateMiB: Math.ceil((entry?.network.bytes ?? 110_000_000) / 1048576 + 900),
  }
}
