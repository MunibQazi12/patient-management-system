import type { Server } from 'node:http';

import { Controller, Get, type INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import type { MockInstance } from 'vitest';

import { Public } from '../src/auth/auth.decorators.js';
import { createTestApp } from './helpers.js';

@Public()
@Controller('broken')
class BrokenController {
  @Get()
  fail() {
    throw new Error('secret detail');
  }

  @Get('database')
  database() {
    throw Object.assign(new Error('unreachable'), { code: 'P1001' });
  }
}

describe('Error responses', () => {
  let app: INestApplication<Server>;
  let log: MockInstance;
  let logError: MockInstance;

  beforeAll(async () => {
    app = await createTestApp([BrokenController]);
  });

  beforeEach(() => {
    log = vi.spyOn(Logger.prototype, 'log').mockReturnValue();
    logError = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the health check without a login', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200, { status: 'ok' });
  });

  it('lists validation problems by field', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'nope', password: 'secret' })
      .expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: 'Some fields are not valid',
      fields: { email: ['email must be an email'] },
      requestId: response.headers['x-request-id'],
    });
  });

  it('hides the cause of an unexpected error but logs it with the id', async () => {
    const response = await request(app.getHttpServer())
      .get('/broken')
      .set('x-request-id', 'trace-12345')
      .expect(500);

    expect(response.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong on our side',
      requestId: 'trace-12345',
    });
    expect(logError).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: 'trace-12345',
        message: 'secret detail',
      }),
    );
  });

  it('answers 503 when the database is unreachable', async () => {
    const response = await request(app.getHttpServer())
      .get('/broken/database')
      .expect(503);

    expect(response.body).toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
  });

  it('uses the same format for an unknown route and broken JSON', async () => {
    const server = app.getHttpServer();
    const unknown = await request(server).get('/nowhere').expect(404);
    const broken = await request(server)
      .post('/auth/login')
      .type('json')
      .send('{"email":')
      .expect(400);

    expect(unknown.body).toMatchObject({ code: 'NOT_FOUND' });
    expect(broken.body).toMatchObject({
      code: 'BAD_REQUEST',
      requestId: broken.headers['x-request-id'],
    });
    expect(broken.headers['x-request-id']).toBeDefined();
  });

  it('logs each request without its query, which may name a patient', async () => {
    await request(app.getHttpServer()).get('/patients?search=ana').expect(401);

    await vi.waitFor(() => {
      expect(log).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'GET',
          path: '/patients',
          status: 401,
        }),
      );
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain('ana');
  });
});
