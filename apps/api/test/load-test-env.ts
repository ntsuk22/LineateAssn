import { existsSync } from 'node:fs';

const envFile = new URL('../../../.env', import.meta.url);
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is required to run the API tests. See .env.example.');
}

// Tests delete data, so they must never use the development database.
if (process.env.TEST_DATABASE_URL === process.env.DATABASE_URL && !process.env.VITEST_ENV_READY) {
  throw new Error('TEST_DATABASE_URL must be different from DATABASE_URL.');
}
process.env.VITEST_ENV_READY = 'true';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
