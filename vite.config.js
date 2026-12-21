import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// `npm run build:single` genera dist/index.html autocontenido (se abre con doble clic).
export default defineConfig(({ mode }) => ({
  base: './', plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: { target: 'es2022', chunkSizeWarningLimit: 15000 },
  test: { include: ['tests/**/*.test.js'], testTimeout: 60000 },
}));
