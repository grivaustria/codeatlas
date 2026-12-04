import { defineConfig, devices } from '@playwright/test';

// Paths are relative to this file (e2e/). Read-only smoke test of a live deployment (deploy.yml, last step): no servers started, no sign-in, no writes.
// SMOKE_APP_URL / SMOKE_API_URL are the production URLs; SMOKE_VERSION the version just deployed (optional).
const app = process.env.SMOKE_APP_URL;
if (!app || !process.env.SMOKE_API_URL) {
  throw new Error('Set SMOKE_APP_URL and SMOKE_API_URL to the deployed web app and API.');
}

export default defineConfig({
  testDir: 'smoke',
  outputDir: 'smoke-results',
  workers: 1,
  retries: 2,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [['list'], ['html', { outputFolder: 'smoke-report', open: 'never' }]],
  use: { baseURL: app, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
