import { createServer, type Server } from 'node:net';

import { PrismaPg } from '@prisma/adapter-pg';

import { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { describeForLog, isDatabaseUnavailable } from './error-details.js';

describe('describeForLog', () => {
  it("keeps a patient's details in a Prisma error out of the log", () => {
    const error = Object.assign(new Error('Invalid value: ana@test.dev'), {
      name: 'PrismaClientValidationError',
    });

    const logged = JSON.stringify(describeForLog(error));

    expect(logged).toContain('PrismaClientValidationError');
    expect(logged).toContain('error-details.spec');
    expect(logged).not.toContain('ana@test.dev');
  });
});

describe('isDatabaseUnavailable', () => {
  let silentServer: Server | undefined;

  afterEach(() => {
    silentServer?.close();
  });

  it('recognises a database that accepts the connection but never answers', async () => {
    const server = createServer().listen(0);
    silentServer = server;
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' ? address?.port : undefined;
    const prisma = new PrismaClient({
      adapter: new PrismaPg({
        connectionString: `postgresql://x:y@127.0.0.1:${String(port)}/z`,
        connectionTimeoutMillis: 200,
      }),
    });

    const error: unknown = await prisma.user
      .findFirst()
      .catch((e: unknown) => e);

    expect(isDatabaseUnavailable(error)).toBe(true);
  });

  it('recognises a query stopped for taking too long, but not other errors', () => {
    const databaseError = (code: string) =>
      new Prisma.PrismaClientKnownRequestError('failed', {
        code: 'P2039',
        clientVersion: 'test',
        meta: { driverAdapterError: { cause: { code } } },
      });

    expect(isDatabaseUnavailable(databaseError('57014'))).toBe(true);
    expect(isDatabaseUnavailable(databaseError('42601'))).toBe(false);
  });
});
