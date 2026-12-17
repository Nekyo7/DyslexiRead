import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = dirname(fileURLToPath(import.meta.url));

const OPENDYSLEXIC_FILES = [
  'opendyslexic-latin-400-normal.woff2',
  'opendyslexic-latin-700-normal.woff2',
  'opendyslexic-latin-400-italic.woff2',
  'opendyslexic-latin-700-italic.woff2',
];

function copyExtensionAssetsPlugin(): Plugin {
  return {
    name: 'copy-extension-assets',
    closeBundle() {
      copyFileSync(
        resolve(rootDir, 'manifest.json'),
        resolve(rootDir, 'dist/manifest.json')
      );

      const fontsOutDir = resolve(rootDir, 'dist/fonts');
      mkdirSync(fontsOutDir, { recursive: true });
      for (const file of OPENDYSLEXIC_FILES) {
        copyFileSync(
          resolve(rootDir, 'node_modules/@fontsource/opendyslexic/files', file),
          resolve(fontsOutDir, file)
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyExtensionAssetsPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(rootDir, 'popup.html'),
        background: resolve(rootDir, 'src/background/index.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background') return 'background.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
