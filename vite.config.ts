import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The client is served beside the existing onCourse client, under its own path.
export const BASE_PATH = '/next/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: false,
    css: false,
    setupFiles: ['./src/test-setup.ts']
  }
});
