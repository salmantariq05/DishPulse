import { defineConfig } from '@playwright/test';

// PLAYWRIGHT_CHROME lets you point at an installed Chrome instead of the downloaded one.
const executablePath = process.env.PLAYWRIGHT_CHROME || undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { executablePath },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
