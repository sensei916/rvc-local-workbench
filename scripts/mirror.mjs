// Pack only explicitly supplied, authorized artifacts. No networking or publication.
import { createHash } from 'node:crypto'
import {
  createReadStream,
  existsSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  statSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
const [input, output] = process.argv.slice(2)
if (!input || !output || existsSync(output))
  throw Error('Provide an input folder and a NEW output folder')
const rows = JSON.parse(
  readFileSync(new URL('../src/facts.json', import.meta.url)),
)
const keys = [
  'hubert.onnx',
  'hubert-v1.onnx',
  'hubert-base-japanese.onnx',
  'rmvpe.onnx',
  'Kim_Vocal_2.onnx',
  ...rows.flatMap(([id]) => [id + '.onnx', id + '/retrieval.bin']),
]
const files = keys.filter((key) => existsSync(join(input, key)))
const previews = rows
  .map(([id]) => id)
  .filter((id) => existsSync(join(input, 'previews', id + '.wav')))
if (!files.length && !previews.length)
  throw Error('No recognized model files or previews')
mkdirSync(output)
mkdirSync(join(output, 'models'))
const manifest = {}
if (previews.length) {
  mkdirSync(join(output, 'models', 'previews'))
  manifest.previews = {}
  for (const id of previews) {
    const path = join(input, 'previews', id + '.wav')
    if (!statSync(path).isFile() || statSync(path).size > 2000000)
      throw Error(id)
    const clip = readFileSync(path)
    if (
      clip.toString('ascii', 0, 4) !== 'RIFF' ||
      clip.toString('ascii', 8, 12) !== 'WAVE'
    )
      throw Error('WAV · ' + id)
    manifest.previews[id] = {
      sha256: createHash('sha256').update(clip).digest('hex'),
    }
    writeFileSync(join(output, 'models', 'previews', id + '.wav'), clip, {
      flag: 'wx',
    })
  }
}
for (const key of files) {
  const file = resolve(input, key)
  if (!statSync(file).isFile() || !statSync(file).size) throw Error(key)
  const whole = createHash('sha256'),
    chunks = [],
    chunkSha256 = []
  let totalSize = 0
  for await (const data of createReadStream(file, {
    highWaterMark: 16 * 1024 * 1024,
  })) {
    const digest = createHash('sha256').update(data).digest('hex')
    const path = 'models/' + digest + '.bin'
    if (!existsSync(join(output, path)))
      writeFileSync(join(output, path), data, { flag: 'wx' })
    whole.update(data)
    totalSize += data.length
    chunks.push(path)
    chunkSha256.push(digest)
  }
  manifest[key] = {
    totalSize,
    sha256: whole.digest('hex'),
    chunks,
    chunkSha256,
  }
  console.log(key, totalSize, manifest[key].sha256)
}
writeFileSync(
  join(output, 'models', 'manifest.json'),
  JSON.stringify(manifest, null, 2),
  { flag: 'wx' },
)
