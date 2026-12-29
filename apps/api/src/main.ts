import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';
import { configureApp } from './configure-app.js';

const app = await NestFactory.create(AppModule);
configureApp(app);

const port = app.get<ConfigService<Env, true>>(ConfigService).get('API_PORT', { infer: true });
await app.listen(port);
Logger.log(`API is running on http://localhost:${port}/api`, 'Bootstrap');
