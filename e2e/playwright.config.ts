import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// Set in CI to test the Docker version. Otherwise Playwright starts the development servers,
// on their own ports and with the test database, so "npm run dev" and its data are not affected.
const runningShopUrl = process.env.E2E_BASE_URL;
const webPort = 5273;
const apiPort = 3100;

export default defineConfig({
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: runningShopUrl ?? `http://localhost:${webPort}`,
    trace: 'retain-on-failure',
  },
  webServer: runningShopUrl ? undefined : developmentServers(),
});

function developmentServers() {
  const envFile = new URL('../.env', import.meta.url);
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  const { TEST_DATABASE_URL } = process.env;
  if (!TEST_DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL is required to run the browser test. See .env.example.');
  }

  const cwd = fileURLToPath(new URL('..', import.meta.url));
  const env = { DATABASE_URL: TEST_DATABASE_URL, API_PORT: String(apiPort) };
  return [
    {
      command: 'npm run db:setup && npm run dev -w apps/api',
      url: `http://localhost:${apiPort}/api/health`,
      cwd,
      env,
    },
    {
      command: `npm run dev -w apps/web -- --port ${webPort}`,
      url: `http://localhost:${webPort}`,
      cwd,
      env,
    },
  ];
}
