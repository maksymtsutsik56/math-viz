import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The film page lives in lgv.html; index.html is the older, standalone Pascal machine.
export default defineConfig({
  // relative asset paths, so the built site also works under a sub-folder (GitHub Pages: /math-viz/)
  base: './',
  server: { open: '/lgv.html' },
  build: {
    rollupOptions: {
      input: {
        lgv: fileURLToPath(new URL('./lgv.html', import.meta.url)),
        short: fileURLToPath(new URL('./short.html', import.meta.url)),
      },
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
