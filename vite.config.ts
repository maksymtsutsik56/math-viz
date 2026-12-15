import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The site is the short film with its proof article (short.html); index.html is an older, unrelated page and is not built.
export default defineConfig({
  // relative asset paths, so the built site also works under a sub-folder (GitHub Pages: /math-viz/)
  base: './',
  server: { open: '/short.html' },
  build: {
    rollupOptions: {
      input: {
        short: fileURLToPath(new URL('./short.html', import.meta.url)),
      },
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
