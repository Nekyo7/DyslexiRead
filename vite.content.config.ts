import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(rootDir, 'src/content/index.ts'),
      name: 'DyslexiReadContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});
