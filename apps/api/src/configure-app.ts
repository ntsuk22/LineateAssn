import type { INestApplication } from '@nestjs/common';

/** Settings shared by the real server and the tests, so both behave the same. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
}
