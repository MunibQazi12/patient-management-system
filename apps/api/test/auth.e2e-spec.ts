import type { Server } from 'node:http';

import { Controller, Delete, Get, type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashSync } from 'bcrypt';
import request from 'supertest';

import { Roles } from '../src/auth/auth.decorators.js';
import type { LoginResult } from '../src/auth/auth.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, resetDatabase } from './helpers.js';

/** Stand-in routes, so the guards are tested apart from any feature. */
@Controller('probe')
class ProbeController {
  @Get()
  read() {
    return { ok: true };
  }

  @Roles('admin')
  @Delete()
  remove() {
    return { ok: true };
  }
}

const PASSWORD = 'test-password';

describe('Authentication and roles', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;

  const login = async (email: string) => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return response.body as LoginResult;
  };
  const read = (token: string) =>
    request(app.getHttpServer()).get('/probe').auth(token, { type: 'bearer' });
  const remove = (token: string) =>
    request(app.getHttpServer())
      .delete('/probe')
      .auth(token, { type: 'bearer' });

  beforeAll(async () => {
    app = await createTestApp([ProbeController]);
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma, hashSync(PASSWORD, 4));
  });

  afterAll(async () => {
    await app.close();
  });

  it('logs in with the agreed response shape, ignoring email case', async () => {
    const body = await login('  Admin@Test.dev ');

    expect(body).toEqual({
      token: expect.any(String) as string,
      user: { email: 'admin@test.dev', role: 'admin' },
    });
  });

  it('answers 401 to a wrong password and 400 to a malformed request', async () => {
    const server = app.getHttpServer();
    await request(server)
      .post('/auth/login')
      .send({ email: 'admin@test.dev', password: 'wrong' })
      .expect(401);
    await request(server)
      .post('/auth/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);
  });

  it('blocks an email after ten attempts, but not other people', async () => {
    // No password, so each attempt is refused without a slow bcrypt check. It
    // still counts, because the limit is applied before validation.
    const attempt = (email: string) =>
      request(app.getHttpServer()).post('/auth/login').send({ email });

    for (let i = 0; i < 10; i++) await attempt('target@test.dev').expect(400);

    const blocked = await attempt(' Target@test.dev').expect(429);
    expect(blocked.body).toMatchObject({ code: 'TOO_MANY_REQUESTS' });
    await attempt('someone-else@test.dev').expect(400);
  });

  it('answers 401 with no token, a tampered token or an expired one', async () => {
    const { token } = await login('admin@test.dev');
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@test.dev' },
    });
    const expired = app
      .get(JwtService)
      .sign({ sub: admin.id, role: 'admin' }, { expiresIn: -1 });
    const forged = new JwtService({ secret: 'some-other-secret' }).sign({
      sub: admin.id,
      role: 'admin',
    });

    await read(token).expect(200);
    await request(app.getHttpServer()).get('/probe').expect(401);
    await read(expired).expect(401);
    await read(forged).expect(401);
  });

  it('lets a user read but answers 403 to an admin-only action', async () => {
    const user = await login('user@test.dev');
    const admin = await login('admin@test.dev');

    await read(user.token).expect(200);
    await remove(user.token).expect(403);
    await remove(admin.token).expect(200);
  });

  it('applies a demotion or removal to tokens already issued', async () => {
    const { token } = await login('admin@test.dev');
    const where = { email: 'admin@test.dev' };

    await prisma.user.update({ where, data: { role: 'user' } });
    await remove(token).expect(403);

    await prisma.user.delete({ where });
    await read(token).expect(401);
  });
});
