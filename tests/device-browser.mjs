// Isolated browser fixture. No production application flags and no trained
// voices. Force just the probe through an attempted WebGPU path, even when
// normal capability checks would skip a software adapter.
import { runUi, folder, probes } from './ui-harness.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const fixture = ['rmvpe.onnx', 'hubert.onnx', 'probe.onnx', 'retrieval.bin'].map((k) => [
  k,
  Array.from(readFileSync(join(probes, k))),
])
const result = await runUi(
  async ({ page, log }) => {
    log.test = 'Attempted WebGPU and WASM comparison. Untrained fixture. Temporary context only.'
    const diagnostics = (log.probeEvents = [])
    page.on('console', (m) => {
      if (m.text().startsWith('AURORA_DEVICE_TEST ')) diagnostics.push(m.text().slice(19))
    })
    log.run = await page.evaluate(async (fixture) => {
      const adapter = await navigator.gpu?.requestAdapter().catch(() => undefined)
      const renderer = adapter?.info?.description ?? ''
      const software = !!(
        adapter?.info?.isFallbackAdapter ||
        adapter?.isFallbackAdapter ||
        /SwiftShader|software|llvmpipe/i.test(renderer)
      )
      const Original = Worker
      let force = true
      window.Worker = class extends Original {
        constructor(url, options) {
          // Test-only wrapper around this build's actual module, in its own
          // ephemeral context. Never destroy a user's hardware device.
          const js =
            'import ' +
            JSON.stringify(String(url)) +
            ';\n(' +
            function instrument() {
              const emit = (value) => console.info('AURORA_DEVICE_TEST ' + value)
              let testDevice
              if (self.GPUAdapter) {
                const request = GPUAdapter.prototype.requestDevice
                GPUAdapter.prototype.requestDevice = async function (...args) {
                  const d = await request.apply(this, args)
                  const sw = !!(
                    this.info?.isFallbackAdapter ||
                    this.isFallbackAdapter ||
                    /SwiftShader|software|llvmpipe/i.test(this.info?.description ?? '')
                  )
                  if (sw) {
                    testDevice = d
                    emit('software-device-opened')
                    d.lost.then((v) => emit('lost-' + v.reason))
                  }
                  return d
                }
              }
              const post = self.postMessage.bind(self)
              self.postMessage = (v, ...rest) => {
                if (v?.stage === 'backend' && v.detail === 'WebGPU' && testDevice) {
                  const d = testDevice
                  testDevice = undefined
                  emit('deliberate-test-device-destroy')
                  d.destroy()
                }
                return post(v, ...rest)
              }
            }.toString() +
            ')()'
          const src = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }))
          super(src, options)
          this.addEventListener('message', () => URL.revokeObjectURL(src), { once: true })
          this.addEventListener('error', () => URL.revokeObjectURL(src), { once: true })
        }
        postMessage(v, opts) {
          if (v?.access && v?.voices && v?.input && typeof v.gpu === 'boolean')
            v = { ...v, gpu: force }
          super.postMessage(v, opts)
        }
      }
      const { createLocalRvcEngine } = await import('./engine.js')
      const api = createLocalRvcEngine({ gpu: false, mirrors: [], history: false })
      const files = fixture.map(([k, b]) => new File([Uint8Array.from(b)], k))
      await api.importModels(files.slice(0, 2), { rightsConfirmed: true })
      const v = await api.importModels(files.slice(2), {
        rightsConfirmed: true,
        rate: 40000,
        encoder: 'hubert.onnx',
      })
      const source = new AudioBuffer({ length: 52017, sampleRate: 40000, numberOfChannels: 1 })
      const a = source.getChannelData(0)
      for (let i = 0; i < a.length; i++)
        a[i] =
          0.15 *
          Math.sin((i * 2 * Math.PI * 223) / 40000) *
          Math.min(1, i / 600, (a.length - i) / 600)
      const runs = []
      for (force of [true, false]) {
        const events = []
        const t = await api.convert({
          input: source,
          mode: 'voice',
          modelId: v.id,
          schedule: 'buffer',
          onProgress: (evt) => {
            if (evt.phase === 'backend') events.push(evt.detail)
          },
        })
        const b = t.audio.getChannelData(0)
        const digest = await crypto.subtle.digest('SHA-256', b.buffer)
        runs.push({
          force,
          events,
          provider: t.provider,
          rate: t.audio.sampleRate,
          frames: t.audio.length,
          hash: Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join(''),
        })
      }
      return { software, adapter: !!adapter, renderer, runs }
    }, fixture)
    const [drop, reference] = log.run.runs
    console.log(JSON.stringify({ run: log.run, events: diagnostics }))
    assert.equal(drop.rate, 40000)
    assert.equal(drop.frames, 52017)
    assert.equal(reference.hash, drop.hash)
    assert(reference.events.some((s) => s.startsWith('WASM')))
    assert(drop.events.some((s) => s.includes('→ WASM')))
    assert.match(drop.provider, /fallback/)
    log.observedLoss = diagnostics.some((s) => s.startsWith('lost-'))
    if (process.env.SOFTWARE === '1' && log.run.software) {
      assert(log.observedLoss)
      assert(drop.events.some((s) => s.includes('DEVICE LOST')))
    }
  },
  { port: 4837, camera: false, softwareDeviceTest: process.env.SOFTWARE === '1' },
)
writeFileSync(
  folder + (process.env.SOFTWARE === '1' ? '/device-software.json' : '/device.json'),
  JSON.stringify(result, null, 2) + '\n',
)
