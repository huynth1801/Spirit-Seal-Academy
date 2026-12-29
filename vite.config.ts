import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0, // không inline sprite — giữ nguyên file để trình duyệt cache
  },
  server: { port: 5173, open: false },
});
