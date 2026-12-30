import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Gives the service worker the list of built files, so that all of them are available offline */
function offlineFiles(): Plugin {
  return {
    name: 'offline-files',
    apply: 'build',
    writeBundle(options, bundle) {
      const files = Object.keys(bundle).filter((name) => name.startsWith('assets/')).sort()
      const path = resolve(options.dir!, 'sw.js')
      const source = readFileSync(path, 'utf8')
      const version = createHash('sha256').update(source + files.join()).digest('hex').slice(0, 12)
      writeFileSync(path, source.replace('__VERSION__', version).replace(' /* __FILES__ */', files.map((name) => `, '/${name}'`).join('')))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), offlineFiles()],
  build: {
    target: 'es2022',
    cssMinify: true,
    minify: 'esbuild',
    chunkSizeWarningLimit: 600, // three.js, downloaded separately
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-dom/client'],
          date: ['date-fns'],
          icons: ['lucide-react'],
        },
      },
    },
  },
})
