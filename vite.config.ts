import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5178,
    proxy: {
      // 本地开发时 /api 交给 wrangler pages dev（npm run dev:api）
      '/api': { target: 'http://127.0.0.1:8788', changeOrigin: true },
    },
  },
});
