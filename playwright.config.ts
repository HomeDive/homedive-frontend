import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:3001',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npx next dev -H 0.0.0.0 -p 3001',
    url: 'http://127.0.0.1:3001',
    reuseExistingServer: true,
  },
});
