import { mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// E2E (docs/ai/06-e2e.md): Playwright starts its own API and web server on their own ports, so a run never
// attaches to a dev server someone else is using. The web app is the production build (real CSP), served by
// `vite preview`; the API runs with server runs off, as in production (D-58).
//
// Owner credentials: E2E_OWNER_USERNAME / E2E_OWNER_PASSWORD from the environment (CI generates throwaway values;
// locally set them in your shell or a git-ignored env file). The API creates that owner on first start.
// Database: E2E_DATABASE_URL (Postgres in CI); without it a fresh SQLite file under e2e/.data/ per run.

const API_PORT = 5100;
const WEB_PORT = 4173;
const API_URL = `http://localhost:${API_PORT}`;
const WEB_URL = `http://localhost:${WEB_PORT}`;

const owner = {
  userName: process.env.E2E_OWNER_USERNAME ?? '',
  password: process.env.E2E_OWNER_PASSWORD ?? '',
};
if (!owner.userName || owner.password.length < 12) {
  throw new Error(
    'Set E2E_OWNER_USERNAME and E2E_OWNER_PASSWORD (12+ characters) before running E2E.'
  );
}

const postgres = process.env.E2E_DATABASE_URL;
const dataDir = resolve('e2e/.data');
// The config also loads in every worker process: only the main process starts from an empty database.
if (!postgres && process.env.TEST_WORKER_INDEX === undefined) {
  if (!process.env.E2E_KEEP_DATA) rmSync(dataDir, { recursive: true, force: true });
  mkdirSync(dataDir, { recursive: true });
}
const database: Record<string, string> = postgres
  ? { Database__Provider: 'Postgres', ConnectionStrings__App: postgres }
  : {
      Database__Provider: 'Sqlite',
      ConnectionStrings__App: `Data Source=${resolve(dataDir, 'app.db')}`,
      ConnectionStrings__Logs: `Data Source=${resolve(dataDir, 'logs.db')}`,
    };

export default defineConfig({
  testDir: 'e2e/tests',
  outputDir: 'e2e/test-results',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { outputFolder: 'e2e/report', open: 'never' }]],
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'dotnet run --project src/CodeAtlas.Api --no-launch-profile',
      cwd: 'backend',
      url: `${API_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        ASPNETCORE_ENVIRONMENT: 'Development',
        PORT: String(API_PORT),
        ...database,
        Database__MigrateOnStartup: 'true',
        Database__SeedOnStartup: 'true',
        Owner__UserName: owner.userName,
        Owner__Email: 'owner@example.com',
        Owner__Password: owner.password,
        Cors__AllowedOrigins__0: WEB_URL,
        Execution__Enabled: 'false',
        // A run signs in many times; keep the production limits' shape but not their size.
        RateLimiting__AuthPermitsPerMinute: '100',
        RateLimiting__AuthGlobalPermitsPerMinute: '100',
        RateLimiting__PublicPermitsPerMinute: '1000',
      },
    },
    {
      command: `npm run build && npx vite preview --port ${WEB_PORT} --strictPort`,
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { VITE_API_BASE_URL: API_URL },
    },
  ],
});
