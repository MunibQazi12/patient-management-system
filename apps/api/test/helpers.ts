import type { Server } from 'node:http';

import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../src/app.module.js';
import { requestLog } from '../src/common/http/request-log.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

/** The real app, plus any stand-in controllers a test needs. */
export async function createTestApp(
  controllers: Type[] = [],
): Promise<INestApplication<Server>> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers,
  }).compile();
  const app = module.createNestApplication<INestApplication<Server>>();
  app.use(requestLog);
  return app.init();
}

/** Empties the database, then adds one admin and one user, in that order. */
export async function resetDatabase(
  prisma: PrismaService,
  passwordHash = 'unused',
) {
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();
  return prisma.user.createManyAndReturn({
    data: [
      { email: 'admin@test.dev', role: 'admin', passwordHash },
      { email: 'user@test.dev', role: 'user', passwordHash },
    ],
  });
}
