import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    // VITE_* variables come from the repo-root .env.
    envDir: resolve(__dirname, '../..'),
    plugins: [react(), tailwindcss()],
  },
});
