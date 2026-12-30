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

export const PlainText = (maxLength: number) =>
  applyDecorators(
    mapString((value) => value.trim()),
    Matches(/^\P{Cc}*$/u, {
      message: '$property must not contain control characters',
    }),
    MaxLength(maxLength),
  );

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
