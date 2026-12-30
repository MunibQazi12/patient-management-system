import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

import { type ApiError, defaultCode } from './api-error.js';
import type { ApiRequest } from './api-request.js';
import { describeForLog, isDatabaseUnavailable } from './error-details.js';

/** Turns anything thrown while handling a request into an ApiError. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Error');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const { requestId } = http.getRequest<ApiRequest>();
    const response = http.getResponse<Response>();
    const error = toApiError(exception);

    if (!(exception instanceof HttpException) && error.statusCode >= 500) {
      this.logger.error({ requestId, ...describeForLog(exception) });
    }
    if (response.headersSent) {
      response.end();
      return;
    }
    response.status(error.statusCode).json({ ...error, requestId });
  }
}

function toApiError(exception: unknown): ApiError {
  if (exception instanceof HttpException) {
    const statusCode = exception.getStatus();
    const body = exception.getResponse();
    const { code, fields } = (
      typeof body === 'object' ? body : {}
    ) as Partial<ApiError>;
    return {
      statusCode,
      code: code ?? defaultCode(statusCode),
      message: exception.message,
      ...(fields && { fields }),
    };
  }

  if (isDatabaseUnavailable(exception)) {
    return {
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'SERVICE_UNAVAILABLE',
      message: 'The service is temporarily unavailable. Please try again',
    };
  }

  // Express reports problems such as an oversized body this way.
  const status = (exception as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return {
      statusCode: status,
      code: defaultCode(status),
      message: 'The request could not be read',
    };
  }

  // A bug or an unknown failure. The details go to the log, not the caller.
  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Something went wrong on our side',
  };
}
