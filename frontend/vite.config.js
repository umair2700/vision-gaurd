import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(() => {
  const target = (process.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')
  return {
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target,
        changeOrigin: true,
      },
      '/results': {
        target,
        changeOrigin: true,
      },
    },
  },
  }
})
