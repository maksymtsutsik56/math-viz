import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The film page lives in lgv.html; index.html is the older, standalone Pascal machine.
export default defineConfig({
  server: { open: '/lgv.html' },
  build: {
    rollupOptions: {
      input: { lgv: fileURLToPath(new URL('./lgv.html', import.meta.url)) },
    },
  },
  test: { include: ['src/**/*.test.ts'] },
});
