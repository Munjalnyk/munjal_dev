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
  // `npm run dev` with the analytics server running (cd analytics && npm start):
  // beacons and the dashboard go through to it. Set VITE_ANALYTICS_DEV=1 to send beacons from localhost.
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/admin': 'http://127.0.0.1:8787',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // never inline fonts as data: URIs (the CSP only allows same-origin fonts)
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rollupOptions: {
      // Each page is its own entry. Never let the bundler hang shared code off an
      // entry chunk: importing an entry runs it, so a project page that loaded a
      // shared piece from the home page's chunk would also start the home page.
      preserveEntrySignatures: 'strict',
      input: {
        main: path.resolve(__dirname, 'index.html'),
        privacy: path.resolve(__dirname, 'privacy.html'),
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
