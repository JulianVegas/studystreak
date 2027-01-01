import { resolve } from 'path'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function precache(): Plugin {
  return {
    name: 'studystreak-precache',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const sw = bundle['service-worker.js']
      if (!sw || sw.type !== 'chunk') throw new Error('Missing service worker entry')
      const publicAssets = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png']
      const generated = Object.keys(bundle).filter(name => name !== 'service-worker.js' && !name.endsWith('.map'))
      const assets = [...new Set(['index.html', ...publicAssets, ...generated])].sort()
      const digest = createHash('sha256')
      for (const name of publicAssets) digest.update(readFileSync(resolve(__dirname, 'public', name)))
      digest.update(assets.join('\n'))
      for (const name of Object.keys(bundle).sort()) {
        const entry = bundle[name]
        digest.update(entry.type === 'chunk' ? entry.code : entry.source)
      }
      if (!sw.code.includes('"__STUDYSTREAK_ASSETS__"') || !sw.code.includes('__STUDYSTREAK_VERSION__'))
        throw new Error('Service worker placeholders missing')
      sw.code = sw.code.replace('"__STUDYSTREAK_ASSETS__"', JSON.stringify(JSON.stringify(assets)))
        .replace('__STUDYSTREAK_VERSION__', digest.digest('hex').slice(0, 24))
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), precache()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        sw: resolve(__dirname, 'src/service-worker.ts'),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'sw' ? 'service-worker.js' : 'assets/[name]-[hash].js',
      },
    },
  },
})
