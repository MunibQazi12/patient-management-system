import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Matches, MaxLength, ValidateBy } from 'class-validator';

import { toE164 } from './phone.js';

const mapString = (map: (value: string) => string) =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? map(value) : value,
  );

export const NormalizeEmail = () =>
  mapString((value) => value.trim().toLowerCase());

/**
 * Trimmed text of limited length. Control characters are refused because
 * PostgreSQL can't store a null character and would fail with a 500.
 */
export const PlainText = (maxLength: number) =>
  applyDecorators(
    mapString((value) => value.trim()),
    Matches(/^\P{Cc}*$/u, {
      message: '$property must not contain control characters',
    }),
    MaxLength(maxLength),
  );

/** Accepts any usual way of writing a number and stores it as E.164. */
export const PhoneNumber = () =>
  applyDecorators(
    mapString((value) => toE164(value) ?? value),
    ValidateBy({
      name: 'phoneNumber',
      validator: {
        validate: (value) =>
          typeof value === 'string' && toE164(value) === value,
        defaultMessage: () =>
          '$property must be a real number with its country code, such as +44 20 7946 0000',
      },
    }),
  );
