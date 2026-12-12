import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { BUILD_DEFINE } from './vite.config';

// The front desk app: its own page and its own build, served beside the full client under its own path.
export const DESK_BASE_PATH = '/desk/';

export default defineConfig({
  base: DESK_BASE_PATH,
  define: BUILD_DEFINE,
  plugins: [react()],
  build: { outDir: 'dist-desk', emptyOutDir: true, rollupOptions: { input: 'desk.html' } }
});
