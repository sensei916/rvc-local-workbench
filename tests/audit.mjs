import { readFileSync, readdirSync } from 'node:fs'
const paths = readdirSync('dist', {
  recursive: true,
  withFileTypes: true,
}).filter((f) => f.isFile())
for (const f of paths) {
  const path = f.parentPath + '/' + f.name
  const data = readFileSync(path).toString('latin1')
  const hit = data.match(
    /\/api\/|rvc-service|\/rvc-api|rvc-cloud-roster|\/api\/rvc|wrangler\.toml|\.onnx$|analytics\.js/i,
  )
  if (hit || /\.(bin|onnx|mp3|wav)$/.test(path))
    throw Error(path + ' ' + hit?.[0])
}
console.log('Static scan OK · ' + paths.length + ' files')
