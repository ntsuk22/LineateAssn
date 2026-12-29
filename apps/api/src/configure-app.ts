import type { INestApplication } from '@nestjs/common';
import { ErrorFilter } from './common/error.filter.js';

/** Settings shared by the real server and the tests, so both behave the same. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
}
