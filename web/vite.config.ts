import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root: projectRoot,
  plugins: [react()],
  envPrefix: ['VITE_'],
  server: { host: '0.0.0.0', fs: { allow: [resolve(projectRoot, '..')] } },
  resolve: { alias: { '@digi-caisse': resolve(projectRoot, '../src') } },
  build: { outDir: 'dist', emptyOutDir: true }
});
