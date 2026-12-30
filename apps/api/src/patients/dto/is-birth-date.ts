import { isISO8601, ValidateBy, type ValidationOptions } from 'class-validator';

const EARLIEST = '1900-01-01';
const FURTHEST_AHEAD_MS = 14 * 60 * 60 * 1000;

export function isBirthDate(value: unknown, now = Date.now()): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  // Strict refuses days that don't exist, such as 30 February.
  if (!isISO8601(value, { strict: true })) return false;

  // "Today" where the date changes first (UTC+14), so that a baby born today
  // can be registered anywhere.
  const today = new Date(now + FURTHEST_AHEAD_MS).toISOString().slice(0, 10);
  return value >= EARLIEST && value <= today;
}

export const IsBirthDate = (options?: ValidationOptions) =>
  ValidateBy(
    {
      name: 'isBirthDate',
      validator: {
        validate: (value) => isBirthDate(value),
        defaultMessage: () =>
          `$property must be a real date (YYYY-MM-DD) from ${EARLIEST} to today`,
      },
    },
    options,
  );
