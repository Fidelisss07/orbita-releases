import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

const ui = (name: string) => resolve(__dirname, `src/ui/${name}/index.html`)

export default defineConfig({
  main: {
    build: { externalizeDeps: true, rollupOptions: { input: { index: resolve(__dirname, 'src/main/index.ts') } } }
  },
  preload: {
    build: {
      externalizeDeps: true,
      rollupOptions: {
        input: { ui: resolve(__dirname, 'src/preload/ui.ts'), tab: resolve(__dirname, 'src/preload/tab.ts') },
        output: { format: 'cjs', entryFileNames: '[name].cjs' }
      }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src/ui'),
    plugins: [react()],
    resolve: { alias: { '@assets': resolve(__dirname, 'assets'), '@styles': resolve(__dirname, 'src/styles') } },
    server: { hmr: { host: 'localhost' } },
    build: {
      rollupOptions: {
        input: Object.fromEntries(
          ['overlay', 'newtab', 'history', 'downloads', 'settings', 'bookmarks', 'uso', 'error', 'certerror', 'incognito'].map((p) => [p, ui(p)])
        )
      }
    }
  }
})
