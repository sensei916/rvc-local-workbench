// Build the optional, local-static-only web host for desktop systems.
// No external Go modules, updates, signing or installers. The two manifest
// hashes bind the host to exactly the dist being packaged.
import { mkdirSync, copyFileSync, readFileSync, cpSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
const out = resolve(process.argv[2] || 'test-results/Preview')
const go = process.env.GO_BIN || 'go'
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const ld = [
  '-s',
  '-w',
  '-buildid=',
  '-X',
  'main.manifestSHA=' + hash('dist/offline-assets.json'),
  '-X',
  'main.workerSHA=' + hash('dist/sw.js'),
].join(' ')
const env = {
  ...process.env,
  CGO_ENABLED: '0',
  GOTOOLCHAIN: 'local',
  GOPROXY: 'off',
  GOMAXPROCS: '2',
  GOTELEMETRY: 'off',
}
const info = execFileSync(go, ['env', 'GOROOT', 'GOVERSION'], { env, encoding: 'utf8' })
  .trim()
  .split(/\r?\n/)
assert.equal(info[1], 'go1.27.5', 'Use the pinned Go toolchain for release builds.')
const targets = [
  ['linux', 'amd64', 'Vela-Linux-x64'],
  ['windows', 'amd64', 'Vela-Windows-x64.exe'],
  ['darwin', 'arm64', 'Vela-macOS-Apple-Silicon'],
  ['darwin', 'amd64', 'Vela-macOS-Intel'],
  ['windows', 'arm64', 'Vela-Windows-ARM64.exe'],
  ['linux', 'arm64', 'Vela-Linux-ARM64'],
]
mkdirSync(out, { recursive: true })
cpSync('dist', join(out, 'studio-next'), { recursive: true })
copyFileSync(join(info[0], 'LICENSE'), join(out, 'Go-LICENSE.txt'))
copyFileSync(join(info[0], 'PATENTS'), join(out, 'Go-PATENTS.txt'))
copyFileSync('scripts/preview.go', join(out, 'preview.go'))
copyFileSync('scripts/start.mjs', join(out, 'start.mjs'))
copyFileSync('docs/start.txt', join(out, '请先阅读.txt'))
for (const [os, arch, file] of targets) {
  if (process.env.LAUNCH_TARGET && process.env.LAUNCH_TARGET !== os + '-' + arch) continue
  const name = join(out, file)
  execFileSync(
    go,
    ['build', '-trimpath', '-buildvcs=false', '-ldflags', ld, '-o', name, 'scripts/preview.go'],
    { env: { ...env, GOOS: os, GOARCH: arch }, stdio: 'inherit' },
  )
  console.log(os, arch, hash(name), file)
}
