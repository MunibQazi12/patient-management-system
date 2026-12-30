import { Prisma } from '../../generated/prisma/client.js';

const codeOf = (error: unknown): string | undefined => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
};

const UNAVAILABLE = new Set([
  'P1001',
  'P1002',
  'P1008',
  'P1017',
  'P2024',
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
]);

const CONNECTION_TIMEOUTS = new Set([
  'Connection terminated due to connection timeout',
  'timeout exceeded when trying to connect',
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
