import { preview } from 'vite'

// Serve the real built SPA and keep /api same-origin, just like the Vercel rewrite.
const [, , port, outDir] = process.argv
await preview({
  configFile: false,
  build: { outDir },
  preview: {
    host: '127.0.0.1',
    port: Number(port),
    strictPort: true,
    proxy: {
      '/api/': {
        target: 'http://127.0.0.1:8788',
        rewrite: path => path.slice('/api'.length),
      },
    },
  },
})
