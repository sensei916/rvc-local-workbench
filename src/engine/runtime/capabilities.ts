let gpu: Promise<boolean> | undefined
type GpuCandidate = {
  isFallbackAdapter?: boolean
  info?: { isFallbackAdapter?: boolean }
  requestDevice: () => Promise<{ destroy: () => void }>
}
type GPUView = { requestAdapter: () => Promise<GpuCandidate | null> }
export function probeGPU() {
  const api = (globalThis.navigator as (Navigator & { gpu?: GPUView }) | undefined)?.gpu
  return (gpu ??= (async () => {
    try {
      const adapter = await api?.requestAdapter()
      if (!adapter || adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) return false
      const device = await adapter.requestDevice()
      device.destroy()
      return true
    } catch {
      return false
    }
  })())
}
export const simd = () =>
  typeof WebAssembly !== 'undefined' &&
  WebAssembly.validate(
    Uint8Array.of(
      0,
      97,
      115,
      109,
      1,
      0,
      0,
      0,
      1,
      5,
      1,
      96,
      0,
      1,
      123,
      3,
      2,
      1,
      0,
      10,
      10,
      1,
      8,
      0,
      65,
      0,
      253,
      15,
      253,
      98,
      11,
    ),
  )
export function runtimeInfo() {
  const threads = globalThis.crossOriginIsolated
    ? Math.min(navigator.hardwareConcurrency || 1, 4)
    : 1
  const wasm = simd()
  return {
    version: 2 as const,
    threads,
    wasm,
    features: {
      audioDecode: typeof OfflineAudioContext !== 'undefined',
      F0: wasm,
      separation: wasm,
      RVC: wasm,
      multiTrack: true,
      encoder: ['wav', 'wav16', 'wav24', 'mp3', 'flac'],
      preview: true,
      cache: typeof indexedDB !== 'undefined',
      jobControl: ['cancel', 'checkpoint', 'resume'],
      opfs: !!navigator.storage?.getDirectory,
      worklet: typeof AudioWorkletNode !== 'undefined',
    },
    backend: wasm ? 'WASM SIMD × ' + threads : 'WASM SIMD unavailable',
  }
}
