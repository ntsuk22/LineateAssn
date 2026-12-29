import 'reflect-metadata';
import { existsSync } from 'node:fs';

const envFile = new URL('../../../.env', import.meta.url);
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is required to run the API tests. See .env.example.');
}

// Tests must never touch the development database.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
