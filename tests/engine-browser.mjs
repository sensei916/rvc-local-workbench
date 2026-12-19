import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const probes = process.env.PROBES
if (!probes)
  throw Error('Generate probes with tests/fixtures.py and set PROBES')
const files = Object.fromEntries(
  ['hubert.onnx', 'rmvpe.onnx', 'probe.onnx', 'retrieval.bin'].map((key) => [
    key,
    Array.from(readFileSync(join(probes, key))),
  ]),
)
const web = await preview({
  preview: { host: '127.0.0.1', port: 4398, strictPort: true },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--disable-dev-shm-usage',
  ],
})
const url = 'http://127.0.0.1:4398/'
try {
  const hashes = []
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      permissions: ['microphone'],
    })
    const p = await context.newPage()
    const blocked = []
    await context.route('**/*', (route) => {
      const path = route.request().url()
      if (path.startsWith(url) || /^(blob|data):/.test(path))
        return route.continue()
      blocked.push(path)
      return route.abort()
    })
    p.on('pageerror', (e) => console.log('pageerror', String(e)))
    p.on('console', (e) => {
      if (e.type() === 'error') console.log(e.text().slice(0, 220))
    })
    await p.goto(url)
    const result = await p.evaluate(
      async ({ files, mobile }) => {
        const { createLocalRvcEngine, installLocalEngine } =
          await import('./engine.js')
        let count = 0
        installLocalEngine((e) => {
          if (typeof e.convert === 'function') count++
        })
        const e = createLocalRvcEngine({ gpu: false, mirrors: [] })
        const require = (ok, msg) => {
          if (!ok) throw Error(msg)
        }
        require(count === 1 && (await e.listVoices()).length === 61, 'adapter')
        await e.setCollection('Example', ['arona'])
        require((await e.listVoices({ collection: 'Example' })).length ===
          1, 'collection')
        const f = (k, a = files[k]) => new File([Uint8Array.from(a)], k)
        await e.importModels([f('hubert.onnx'), f('rmvpe.onnx')])
        let ids = []
        for (let i = 0; i < 3; i++) {
          const b = Uint8Array.from(files['retrieval.bin'])
          new Float32Array(b.buffer, 16).fill(i * 0.02)
          const v = await e.importModels(
            [f('probe.onnx'), f('retrieval.bin', b)],
            { rate: i === 2 ? 48000 : 40000 },
          )
          ids.push(v.id)
        }
        const dry = await e.synthesizeLocalTts('Hello, local studio.', {
          language: 'en',
        })
        require(dry.duration > 0.1, 'TTS')
        const mic = await e.recordMicrophone()
        await new Promise((r) => setTimeout(r, 400))
        mic.pause()
        mic.resume()
        const recorded = await mic.stop()
        require(recorded.length > 0, 'PCM capture')
        const input = new AudioBuffer({
          numberOfChannels: 1,
          sampleRate: 48000,
          length: 48000 * 5 + 137,
        })
        const a = input.getChannelData(0)
        for (let i = 0; i < a.length; i++)
          a[i] = 0.1 * Math.sin((2 * Math.PI * 220 * i) / 48000)
        await e.setPreviewAudio(ids[0], input)
        const preview = await e.decodeAudio(await e.getPreviewAudio(ids[0]))
        require(preview.duration === 3, 'local preview')
        const modelId = ids[0],
          mode = 'voice'
        const health = await e.analyzeInputAudio(input, { modelId })
        require(health.medianF0Hz === 220 && !health.isSong, 'health')
        const events = []
        const opts = {
          input,
          mode,
          modelId,
          onProgress: (event) => events.push(event),
        }
        const out = await e.convert({
          ...opts,
          schedule: mobile ? 'stream' : 'buffer',
        })
        require(out.audio.length === Math.round(input.duration * 40000) &&
          out.historyId, 'frames/history ' + out.historyError)
        require(events.every(
          (v, i) =>
            v.percent >= (events[i - 1]?.percent ?? 0) &&
            v.humanMessageZh &&
            v.humanMessageEn,
        ) && events.at(-1).percent === 100, 'progress')
        const file = await e.exportAudio(out.audio, 'wav16')
        require((await e.decodeAudio(file)).length ===
          out.audio.length, 'PCM16')
        const hash = async (b) =>
          Array.from(
            new Uint8Array(
              await crypto.subtle.digest('SHA-256', b.getChannelData(0)),
            ),
          )
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')
        const digest = await hash(out.audio)
        const restored = await e.decodeAudio((await e.getHistory())[0].audio)
        require((await hash(restored)) === digest, 'WAV32 restore')
        const mix = await e.renderMix(out.stems, { muteVocal: true })
        require(!mix.getChannelData(0).some(Boolean), 'mute')
        events.length = 0
        const results = await e.auditionMultipleVoices({
          ...opts,
          modelIds: ids,
          previewRangeSec: [0.6, 4.2],
        })
        const features = events.filter((v) => v.phase === 'features').length
        require(results.length === 3 &&
          results.every(
            (o, i) => o.audio.length === (i === 2 ? 172800 : 144000),
          ) &&
          features === 2, 'audition ' + features)
        require(events.filter((v) => v.phase === 'pitch' && v.percent === 55)
          .length === 1, 'RMVPE count')
        require((await e.getHistory()).length === 1, 'preview privacy')
        const ac = new AbortController()
        const abort = await e
          .convert({
            ...opts,
            signal: ac.signal,
            onProgress: (evt) => {
              if (evt.phase === 'pitch') ac.abort()
            },
          })
          .then(
            () => false,
            (e) => e.name === 'AbortError',
          )
        require(abort, 'cancel')
        const canvas = document.createElement('canvas')
        canvas.width = 160
        canvas.height = 90
        const video = await e.exportVideo(canvas, recorded, 'webm', {
          draw: (t) => canvas.getContext('2d').fillRect(0, 0, 160 * t, 20),
        })
        require(video.size > 100, 'webm')
        return {
          digest,
          features,
          frames: out.audio.length,
          video: video.size,
          mic: recorded.length,
        }
      },
      { files, mobile },
    )
    console.log({ mobile, ...result })
    hashes.push(result.digest)
    await p.reload()
    assert.equal(
      await p.evaluate(async () => {
        const { localRvcEngine: e } = await import('./engine.js')
        const h = await e.getHistory()
        await e.clearHistory()
        await e.clearCache()
        return h.length
      }),
      1,
    )
    assert.deepEqual(blocked, [])
    await context.close()
  }
  assert.equal(hashes[0], hashes[1])
  console.log('PASS buffered vs streamed, shared features and history')
} finally {
  await browser.close()
  web.httpServer.close()
}
