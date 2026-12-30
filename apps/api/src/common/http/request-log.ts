import { randomUUID } from 'node:crypto';

import { Logger } from '@nestjs/common';
import type { NextFunction, Response } from 'express';

import type { ApiRequest } from './api-request.js';

const SAFE_ID = /^[\w-]{8,64}$/;
const logger = new Logger('Request');

/**
 * Gives each request an id and writes one log line when it ends. Must be added
 * with app.use() before the app starts: middleware set up in a module runs
 * after the body is parsed, so unreadable requests would go unlogged.
 */
export function requestLog(
  request: ApiRequest,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = performance.now();

  // Keep the caller's id if it has one, so a single id follows the request
  // from the web server to here.
  const received = request.get('x-request-id');
  const requestId =
    received && SAFE_ID.test(received) ? received : randomUUID();
  request.requestId = requestId;
  response.setHeader('x-request-id', requestId);

  // "close" also fires when the caller gives up before getting an answer.
  response.once('close', () => {
    logger.log({
      requestId,
      method: request.method,
      // Path only: the query can hold a patient's name.
      path: request.originalUrl.split('?')[0],
      status: response.statusCode,
      aborted: !response.writableFinished,
      durationMs: Math.round(performance.now() - startedAt),
      userId: request.user?.id,
    });
  });

  next();
}
