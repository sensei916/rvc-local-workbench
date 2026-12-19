import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { host: '127.0.0.1', port: 4387, strictPort: true },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
})
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:4387')
  const result = await page.evaluate(async () => {
    const { chorus } = await import('/src/engine/audio.ts')
    const n = 48000
    const tracks = new Map([
      ['a', new Float32Array(n).fill(0.4)],
      ['b', new Float32Array(n).fill(-0.4)],
    ])
    const out = await chorus(
      tracks,
      [
        { id: 'a', start: 0 },
        { id: 'b', start: 0.4 },
        { id: 'a', start: 0.7 },
      ],
      48000,
      n,
    )
    return {
      n: out.length,
      left: out[1000],
      center: out[19200],
      right: out[24000],
      last: out[45000],
      step: out.reduce(
        (s, v, i) => Math.max(s, Math.abs(v - out[i ? i - 1 : 0])),
        0,
      ),
    }
  })
  console.log(result)
  assert.ok(
    result.n === 48000 &&
      result.left > 0.39 &&
      Math.abs(result.center) < 0.002 &&
      result.right < -0.39 &&
      result.last > 0.39 &&
      result.step < 0.001,
  )
} finally {
  await browser.close()
  await server.close()
}
