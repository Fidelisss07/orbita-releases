// Servidor só da pré-visualização das telas (/preview), fora do app e fora do build final.
// Usa as miniaturas de assets/demo/, por isso não entra no electron-vite.
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: resolve(__dirname, 'src/ui'),
  plugins: [react()],
  resolve: { alias: { '@assets': resolve(__dirname, 'assets'), '@styles': resolve(__dirname, 'src/styles') } },
  server: { port: 5199, strictPort: true, open: false, fs: { allow: [resolve(__dirname)] } }
})
