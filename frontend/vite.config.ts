import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [reactRouter()],
  // Ön-render sırasında MUI ve Emotion'ın tek bir kopyası kullanılsın (MUI'nin React Router örneğindeki ayar).
  ssr: {
    optimizeDeps: { include: ['@emotion/*', '@mui/*'] },
    noExternal: ['@emotion/*', '@mui/*'],
  },
  server: {
    proxy: {
      '/api': 'http://localhost:5216',
      '/uploads': 'http://localhost:5216',
      '/hubs': { target: 'http://localhost:5216', ws: true },
    },
  },
})
