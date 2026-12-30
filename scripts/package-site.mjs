import {
  readdirSync,
  mkdirSync,
  copyFileSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
} from 'node:fs'
import { join, relative } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const root = 'dist'
const licenseDir = join(root, 'licenses')
mkdirSync(licenseDir, { recursive: true })
const legal = [
  ['AFM1-NOTES.md','AFM1 · 原创合成音色来源、用途及训练方法'],
  ['MPL-2.0.txt', 'Mediabunny · MPL 2.0'],
  ['GPL-3.txt', 'GNU GPL 3 · eSpeak NG'],
  ['espeak-build.md', 'eSpeak NG · 对应源代码与构建路径'],
  ['LAME-notice.txt', 'LAME · 署名与说明'],
  ['LGPL-3.txt', 'GNU LGPL 3 · LAME'],
  ['OFL.txt', 'SIL OFL · Public Sans'],
  ['ONNX-LICENSE.txt', 'ONNX Runtime Web · MIT'],
  ['credits.md', '基础版本引用与出处'],
]
for (const [name] of legal) copyFileSync('docs/' + name, join(licenseDir, name))
copyFileSync('public/LICENSE-liquid-glass.txt', join(licenseDir, 'Liquid-Glass-MIT.txt'))
copyFileSync('dist/.vite/license.md', join(licenseDir, 'dependencies.md'))
unlinkSync('dist/.vite/license.md')
rmdirSync('dist/.vite')
legal.push(
  ['Liquid-Glass-MIT.txt', 'Liquid Glass · MIT'],
  ['dependencies.md', '当前构建依赖清单与许可'],
)
const links = legal
  .map(([file, label]) => '<li><a href="./' + file + '">' + label + '</a></li>')
  .join('\n')
writeFileSync(
  join(licenseDir, 'index.html'),
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Vela Studio 3.0 · 软件许可</title><style>body{margin:7vh auto;padding:0 24px;max-width:680px;color:#19213d;background:#f4f7ff;font:16px/1.8 system-ui}a{color:#4833b7}li{margin:.6rem 0}</style><main><a href="../">← Vela Studio</a><h1>软件许可与出处</h1><p>软件和运行时许可不授予任何声线权重、训练材料或录音的使用权。旧角色仅附目录元数据。可选的 AFM1 音色仅使用本项目的数学合成训练数据。</p><ul>' +
    links +
    '</ul><p>开发和构建信息随同版本完整源码包提供。第三方模块保留各自许可。<a href="https://github.com/Vanilagy/mediabunny/tree/v1.66.8" rel="noreferrer">Mediabunny 1.66.8 对应源代码</a>。项目所有者尚未在本包中授予新的对外再许可。</p></main></html>',
)
const sha = (data) => createHash('sha256').update(data).digest('hex')
const entry = (name) => {
  const data = readFileSync(join(root, name))
  return { name, bytes: data.byteLength, sha256: sha(data) }
}
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => relative(root, join(e.parentPath, e.name)).replaceAll('\\', '/'))
  .sort()
assert(
  !files.includes('sw.js') && !files.includes('offline-assets.json'),
  'Build a clean dist before packaging',
)
assert(files.every((name) => /^[\w.\/-]+$/.test(name) && !name.split('/').includes('..')))
const entries = files.map(entry)
const source = readFileSync('scripts/service-worker.js', 'utf8')
const id = sha(JSON.stringify(entries) + source).slice(0, 22)
const json = JSON.stringify({ release: id, entries }, null, 2) + '\n'
writeFileSync('dist/offline-assets.json', json)
entries.push(entry('offline-assets.json'))
const script =
  'const RELEASE=' +
  JSON.stringify(id) +
  '\nconst ENTRIES=' +
  JSON.stringify(entries) +
  '\n' +
  source
writeFileSync('dist/sw.js', script)
console.log(
  'Offline release',
  id,
  entries.length,
  'verified public files',
  entries.reduce((n, e) => n + e.bytes, 0),
  'bytes',
)
