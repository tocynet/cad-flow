import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    strictPort: true,
    proxy: {
      // CadQuery API へのプロキシ
      '/api/cadquery': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/cadquery/, ''),
      },
      // STEP ファイル出力へのプロキシ
      '/output': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      // Online 3D Viewer へのプロキシ
      '/viewer': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/viewer/, '/website'),
      },
    },
  },
})
