import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

const envFile = new URL('../../.env', import.meta.url);
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  // "prisma generate" runs on install, before .env exists, so the URL may be missing here.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
