import { BadRequestException, HttpStatus } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
  fields?: Record<string, string[]>;
  requestId?: string;
}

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
