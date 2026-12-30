import { withAurora } from './aurora'
import { allPermits, registerPermits, revokePermits } from '../engine/assets/authorization'
import { runtimeInfo, probeGPU } from '../engine/runtime/capabilities'
import { createLocalRvcEngine, localRvcEngine } from './localRvcEngine'
import { mockEngine } from './mockEngine'
import type { VoiceStudioAdapter } from '../contracts/engine'
export * from './localRvcEngine'
export function installLocalEngine(register: (e: typeof localRvcEngine) => void) {
  register(localRvcEngine)
}
let supported: boolean | undefined
export function adapter(mirrors?: string[], extended = true): VoiceStudioAdapter {
  const e = createLocalRvcEngine({ mirrors })
  let measuredVideo: string[] = []
  const base: VoiceStudioAdapter = {
    ...e,
    probeGPU,
    authorizeSources: registerPermits,
    revokeSources: revokePermits,
    getPermits: allPermits,
    async inspectEncoders(width, height, channels) {
      const support = await e.inspectEncoders(width, height, channels)
      measuredVideo = (['webm', 'mp4'] as const).filter((k) => support[k])
      return support
    },
    getCapabilities() {
      if (supported === undefined) {
        const gl = document.createElement('canvas').getContext('webgl2')
        supported = !!gl
        gl?.getExtension('WEBGL_lose_context')?.loseContext()
      }
      return {
        demo: false,
        webgl: supported,
        ...runtimeInfo(),
        // A synchronous hint is not evidence of a working encoder pair.
        // Both front ends call inspectEncoders before enabling formats.
        video: measuredVideo.slice(),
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
  return extended ? withAurora(base) : base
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
  const real = adapter(mirrors, false)
  return registerEngineAdapter(demo ? mockEngine(real) : real)
}
