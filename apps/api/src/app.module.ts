import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';

import { AuthModule } from './auth/auth.module.js';
import { validationException } from './common/http/api-error.js';
import { ApiExceptionFilter } from './common/http/api-exception.filter.js';
import { validateEnv } from './config/env.js';
import { HealthController } from './health/health.controller.js';
import { PatientsModule } from './patients/patients.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
      validate: validateEnv,
    }),
    PrismaModule,
    AuthModule,
    PatientsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        // Unknown fields are dropped, not refused, so a client can send back
        // the whole patient it was given, as the API contract describes.
        whitelist: true,
        transform: true,
        exceptionFactory: validationException,
      }),
    },
  ],
})
export class AppModule {}
