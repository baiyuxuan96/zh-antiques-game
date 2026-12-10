import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps the build portable: it can be served from any path (GitHub Pages, Cloudflare Pages, a CDN folder).
export default defineConfig({
  plugins: [react()],
  base: './',
  // Older iPhones: transpile syntax down to what Safari 13+ understands.
  build: { target: ['es2019', 'safari13'], chunkSizeWarningLimit: 800 },
  test: { include: ['tests/**/*.test.ts'] },
} as any);
