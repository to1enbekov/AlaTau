import { build, preview } from 'vite'
const outDir = 'output/offline'
await build({ mode: 'offline', logLevel: 'error', build: { outDir } })
await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 4191, strictPort: true } })
