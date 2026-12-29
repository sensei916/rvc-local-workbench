// Exercise only the caller's own extracted release, via a loopback URL.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
const dir = resolve(process.argv[2] || 'test-results/Preview')
const url = 'http://127.0.0.1:41872/studio-next/'
const manifest = JSON.parse(readFileSync(join(dir, 'studio-next', 'offline-assets.json'), 'utf8'))
const sha = (b) => createHash('sha256').update(b).digest('hex')
const results = []
for (const cmd of ['node', 'native']) {
  let log = ''
  const p =
    cmd === 'node'
      ? spawn(process.execPath, [join(dir, 'start.mjs')], { cwd: dir })
      : spawn(join(dir, 'Vela-Linux-x64'), ['--no-open'], { cwd: dir })
  p.stdout.on('data', (data) => {
    log += data.toString()
  })
  p.stderr.on('data', (data) => {
    log += data.toString()
  })
  try {
    const time = Date.now()
    while (!log.includes(url) && Date.now() - time < 45000 && p.exitCode === null) await wait(120)
    assert.ok(log.includes(url), log)
    const checked = []
    for (const file of [...manifest.entries, { name: 'sw.js' }, { name: 'offline-assets.json' }]) {
      const response = await fetch(url + file.name)
      assert.equal(response.status, 200, file.name)
      const data = new Uint8Array(await response.arrayBuffer())
      assert.equal(
        sha(data),
        file.sha256 || sha(readFileSync(join(dir, 'studio-next', file.name))),
        file.name,
      )
      const type = response.headers.get('content-type')
      if (/\.m?js$/.test(file.name)) assert.match(type, /javascript/)
      if (file.name.endsWith('.css')) assert.match(type, /text\/css/)
      checked.push(file.name)
    }
    const index = await fetch(url)
    assert.equal(
      sha(new Uint8Array(await index.arrayBuffer())),
      manifest.entries.find((f) => f.name === 'index.html').sha256,
    )
    results.push({
      method: cmd,
      site: manifest.release,
      files: checked.length,
      verified: true,
      path: '/studio-next/',
    })
    if (cmd === 'native' && process.env.VERIFY_OFFLINE === '1') {
      const c = spawn(process.execPath, ['tests/pwa-browser.mjs'], {
        env: { ...process.env, VELA_LOCAL_URL: url },
        stdio: ['ignore', 'inherit', 'inherit'],
      })
      const [status] = await once(c, 'exit')
      assert.equal(status, 0)
    }
  } finally {
    if (p.exitCode === null) {
      p.kill('SIGTERM')
      await once(p, 'exit')
    }
  }
}
console.error(JSON.stringify({ results }))
