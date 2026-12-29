import { execSync } from 'node:child_process';
import './load-test-env.js';

/** Runs once before all tests: brings the test database to the latest migration. */
export default function setup(): void {
  execSync('npx prisma migrate deploy', { stdio: ['ignore', 'ignore', 'inherit'] });
}
