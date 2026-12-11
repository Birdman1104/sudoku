import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base path so the built bundle can be deployed on any static host,
  // subpath (GitHub Pages, itch.io), or wrapped in Capacitor / Electron / Tauri.
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: {
    host: true,
    port: 5173,
  },
});
