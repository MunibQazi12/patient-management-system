import { Prisma } from '../../generated/prisma/client.js';

const codeOf = (error: unknown): string | undefined => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
};

const UNAVAILABLE = new Set([
  'P1001', // can't reach the database
  'P1002', // reached it, but it timed out
  'P1008', // operation timed out
  'P1017', // it closed the connection
  'P2024', // no free connection in the pool
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
]);

// The PostgreSQL driver gives these no code, only a message.
const CONNECTION_TIMEOUTS = new Set([
  'Connection terminated due to connection timeout',
  'timeout exceeded when trying to connect', // every connection stayed busy
]);

const STATEMENT_TIMEOUT = '57014';

export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const { driverAdapterError } = (error.meta ?? {}) as {
      driverAdapterError?: { cause?: unknown };
    };
    if (codeOf(driverAdapterError?.cause) === STATEMENT_TIMEOUT) return true;
  }
  return (
    UNAVAILABLE.has(codeOf(error) ?? '') ||
    CONNECTION_TIMEOUTS.has(error.message)
  );
}

/**
 * Leaves out the message of a Prisma error, which can quote the values in the
 * query: here, a patient's details.
 */
export function describeForLog(error: unknown) {
  if (!(error instanceof Error)) return { name: typeof error };

  const isPrisma = error.name.startsWith('Prisma');
  return {
    name: error.name,
    code: codeOf(error),
    message: isPrisma ? undefined : error.message,
    stack: error.stack
      ?.split('\n')
      .filter((line) => /^\s+at /.test(line))
      .join('\n'),
  };
}
