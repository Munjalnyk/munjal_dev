import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// Every projects/<slug>.html is its own page, served at /projects/<slug>
// (vercel.json → cleanUrls).
const projectPages = Object.fromEntries(
  fs
    .readdirSync(path.resolve(__dirname, 'projects'))
    .filter((f) => f.endsWith('.html'))
    .map((f) => [f.replace(/\.html$/, ''), path.resolve(__dirname, 'projects', f)]),
)

export default defineConfig({
  plugins: [react()],
  publicDir: 'assets',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // never inline fonts as data: URIs (the CSP only allows same-origin fonts)
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        ...projectPages,
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
            return 'vendor'
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'motion'
          }
        },
      },
    },
    target: 'esnext',
  },
})
