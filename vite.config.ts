import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base so dist/ works on GitHub Pages subpaths, Vercel, and Netlify without changes.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
