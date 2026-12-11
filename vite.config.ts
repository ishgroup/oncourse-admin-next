import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The client is served beside the existing onCourse client, under its own path.
export const BASE_PATH = '/next/';

// Which build this is, as the image workflow describes it. A build made any other way says nothing.
const environment = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const said = (name: string) => (environment[name] ?? '').trim().slice(0, 120);
const BUILD = { number: said('BUILD_NUMBER'), commit: said('BUILD_COMMIT'), time: said('BUILD_TIME'), by: said('BUILD_BY'), change: said('BUILD_CHANGE') };

// Shared with the front desk app's build, so both say which build they are in the same way.
export const BUILD_DEFINE = { __BUILD__: JSON.stringify(BUILD) };

export default defineConfig({
  base: BASE_PATH,
  define: BUILD_DEFINE,
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: false,
    css: false,
    setupFiles: ['./src/test-setup.ts']
  }
});
