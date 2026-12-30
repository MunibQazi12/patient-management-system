import { ConsoleLogger, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { requestLog } from './common/http/request-log.js';
import type { Env } from './config/env.js';

// One JSON object per line in production, readable text while developing.
Logger.overrideLogger(
  new ConsoleLogger({ json: process.env.NODE_ENV === 'production' }),
);

const app = await NestFactory.create(AppModule);
app.use(requestLog);
app.enableShutdownHooks();

const config = app.get<ConfigService<Env, true>>(ConfigService);
await app.listen(config.get('PORT', { infer: true }));
