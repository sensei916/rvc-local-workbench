import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
const file = readFileSync('public/vela.svg', 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  for (const [name, size] of [
    ['vela-192', 192],
    ['vela-512', 512],
    ['vela-safe-512', 512],
  ]) {
    const data = await page.evaluate(
      async ({ svg, size }) => {
        const image = new Image()
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        canvas.getContext('2d').drawImage(image, 0, 0, size, size)
        return canvas.toDataURL('image/png').split(',')[1]
      },
      { svg: name.includes('safe') ? file.replace('rx="14"', 'rx="0"') : file, size },
    )
    writeFileSync('public/' + name + '.png', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
