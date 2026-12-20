import { createLocalRvcEngine, localRvcEngine } from './localRvcEngine'
import { mockEngine } from './mockEngine'
import type { VoiceStudioAdapter } from '../contracts/engine'
export * from './localRvcEngine'
export function installLocalEngine(
  register: (e: typeof localRvcEngine) => void,
) {
  register(localRvcEngine)
}
let supported: boolean | undefined
export function adapter(mirrors?: string[]): VoiceStudioAdapter {
  const e = createLocalRvcEngine({ mirrors })
  return {
    ...e,
    getCapabilities() {
      if (supported === undefined) {
        const gl = document.createElement('canvas').getContext('webgl2')
        supported = !!gl
        gl?.getExtension('WEBGL_lose_context')?.loseContext()
      }
      return {
        demo: false,
        webgl: supported,
        backend:
          ('gpu' in navigator ? 'WebGPU / ' : '') +
          'WASM SIMD × ' +
          (crossOriginIsolated
            ? Math.min(navigator.hardwareConcurrency || 1, 4)
            : 1),
        video: ['webm', 'mp4'].filter(
          (f) =>
            typeof MediaRecorder !== 'undefined' &&
            MediaRecorder.isTypeSupported(
              f === 'mp4' ? 'video/mp4' : 'video/webm;codecs=vp8,opus',
            ),
        ),
      }
    },
    listTtsVoices: () => [
      { name: '中文', language: 'cmn' },
      { name: 'English', language: 'en' },
      { name: '日本語', language: 'ja' },
      { name: 'Español', language: 'es' },
      { name: 'Français', language: 'fr' },
      { name: 'Italiano', language: 'it' },
    ],
    listModels: e.listVoices,
    importLocalModel: e.importModels,
    exportModelPackage: e.exportModel,
    convertVoice: (r) => e.convert({ ...r, mode: 'voice' }),
    convertSong: (r) => e.convert({ ...r, mode: 'song' }),
    convertChorus: (r) => e.convert({ ...r, mode: 'chorus' }),
  }
}
let current: VoiceStudioAdapter
export function registerEngineAdapter(a: VoiceStudioAdapter) {
  current = a
  return a
}
export function engine() {
  return current
}
export function selectEngine(demo: boolean, mirrors?: string[]) {
  const real = adapter(mirrors)
  return registerEngineAdapter(demo ? mockEngine(real) : real)
}
