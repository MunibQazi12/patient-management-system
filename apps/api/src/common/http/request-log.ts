import { randomUUID } from 'node:crypto';

import { Logger } from '@nestjs/common';
import type { NextFunction, Response } from 'express';

import type { ApiRequest } from './api-request.js';

const SAFE_ID = /^[\w-]{8,64}$/;
const logger = new Logger('Request');

export function requestLog(
  request: ApiRequest,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = performance.now();

  const received = request.get('x-request-id');
  const requestId =
    received && SAFE_ID.test(received) ? received : randomUUID();
  request.requestId = requestId;
  response.setHeader('x-request-id', requestId);

  response.once('close', () => {
    logger.log({
      requestId,
      method: request.method,
      path: request.originalUrl.split('?')[0],
      status: response.statusCode,
      aborted: !response.writableFinished,
      durationMs: Math.round(performance.now() - startedAt),
      userId: request.user?.id,
    });
  });

  next();
}
