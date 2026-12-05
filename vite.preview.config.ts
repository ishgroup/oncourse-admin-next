import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Builds the clickable preview: the real client with invented data, as a page that needs no server.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist-preview', emptyOutDir: true, rollupOptions: { input: 'preview.html' } }
});
