import { defineConfig } from '@playwright/test';

// Uses the system Edge (no browser download). Serves the built staging output.
export default defineConfig({
  testDir: 'tests',
  outputDir: 'build/test-results',
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4321', channel: process.env.CI ? undefined : 'msedge' },
  webServer: {
    command: 'npx astro preview --host 127.0.0.1 --port 4321',
    url: 'http://127.0.0.1:4321',
    reuseExistingServer: false,
    env: { SITE_STAGE: 'staging', OUT_DIR: 'build/staging' },
  },
});
