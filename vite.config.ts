import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],

    // Base URL - change to '/repository-name/' for GitHub Pages
    base: '/',

    build: {
      outDir: 'dist',
      sourcemap: true,
    },

    server: {
      port: 5173,
      // Proxy API requests in development to avoid CORS issues
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:5000',
          changeOrigin: true,
          rewrite: (path) => path,
        },
        '/csharp-api': {
          target: env.VITE_CSHARP_API_URL || 'http://localhost:5080',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/csharp-api/, '/api'),
        },
      },
    },
  }
})
