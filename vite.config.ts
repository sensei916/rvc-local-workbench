import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { commandIds } from './scripts/control-id'
const staticFiles: Record<string, string> = {}
for (const ext of ['js'])
  staticFiles['espeak-ng.' + ext] = '@echogarden/espeak-ng-emscripten/espeak-ng.' + ext
for (const ext of ['mjs'])
  staticFiles['ort-wasm-simd-threaded.jsep.' + ext] =
    'onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.' + ext
const mime = (id: string) =>
  id.endsWith('wasm')
    ? 'application/wasm'
    : id.endsWith('js')
      ? 'text/javascript'
      : 'application/octet-stream'
export default defineConfig({
  base: './',
  resolve: {
    conditions: ['onnxruntime-web-use-extern-wasm', 'module', 'browser', 'development|production'],
  },
  plugins: [
    commandIds(),
    react(),
    tailwindcss(),
    {
      name: 'local-runtimes',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const id = req.url?.split('/runtime/')[1]?.split('?')[0]
          if (!id || !Object.hasOwn(staticFiles, id)) return next()
          res.setHeader('Content-Type', mime(id))
          res.end(readFileSync('node_modules/' + staticFiles[id]))
        })
      },
      generateBundle() {
        for (const [key, path] of Object.entries(staticFiles))
          this.emitFile({
            type: 'asset',
            fileName: 'runtime/' + key,
            source: readFileSync('node_modules/' + path),
          })
      },
    },
  ],
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    license: true,
    rollupOptions: {
      preserveEntrySignatures: 'exports-only',
      input: { index: 'index.html', engine: 'src/adapters/index.ts' },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'engine' ? 'engine.js' : 'assets/[name]-[hash].js',
      },
    },
  },
})
