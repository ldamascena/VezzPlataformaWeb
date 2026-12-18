import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
    // A API não tem CORS: em desenvolvimento, as chamadas passam pelo proxy.
    server: { proxy: { '/api': env.VEZZ_API_URL || 'http://localhost:5080' } },
  }
})
