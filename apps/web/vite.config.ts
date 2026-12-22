import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dev proxy: /api -> local PHP backend. In production the SPA is served
// from the same origin as /api (cPanel static hosting + PHP rewrite).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // Dev proxy target; override with VITE_API_PROXY if backend runs elsewhere.
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
      '/uploads': {
        // Serve uploaded images from the PHP backend during development.
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});