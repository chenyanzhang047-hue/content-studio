import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const writeToken = env.CONTENT_STUDIO_WRITE_TOKEN || process.env.CONTENT_STUDIO_WRITE_TOKEN || ''

  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq, req) => {
              const method = (req.method ?? 'GET').toUpperCase()
              if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return
              if (!writeToken) return
              // Inject local workshop credential so the browser never holds the secret.
              proxyReq.setHeader('Authorization', `Bearer ${writeToken}`)
            })
          },
        },
      },
    },
  }
})
