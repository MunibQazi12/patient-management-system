import { isBirthDate } from './is-birth-date.js';

describe('isBirthDate', () => {
  const now = Date.parse('2026-03-10T12:00:00Z');

  it.each(['1900-01-01', '2024-02-29', '2026-03-10', '2026-03-11'])(
    'accepts %s',
    (value) => {
      expect(isBirthDate(value, now)).toBe(true);
    },
  );

  it.each([
    ['a day that does not exist', '2023-02-29'],
    ['a future date', '2026-03-12'],
    ['a date before 1900', '1899-12-31'],
    ['a timestamp', '2000-01-01T00:00:00Z'],
    ['another format', '01/02/2000'],
    ['a number', 20000101],
  ])('refuses %s', (_, value) => {
    expect(isBirthDate(value, now)).toBe(false);
  });
});
