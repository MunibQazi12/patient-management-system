import { BadRequestException, HttpStatus } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

/** The body of every failed response. */
export interface ApiError {
  statusCode: number;
  /** Stable, for code to branch on. The message is for people and may change. */
  code: string;
  message: string;
  /** Validation problems by field, ready to show beside the form inputs. */
  fields?: Record<string, string[]>;
  /** Also in the logs, so a report from a user can be traced. */
  requestId?: string;
}

/** 404 becomes "NOT_FOUND". */
export const defaultCode = (status: number): string =>
  HttpStatus[status] ?? 'ERROR';

export function validationException(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Some fields are not valid',
    fields: Object.fromEntries(
      errors.map((error) => [
        error.property,
        Object.values(error.constraints ?? {}),
      ]),
    ),
  });
}
