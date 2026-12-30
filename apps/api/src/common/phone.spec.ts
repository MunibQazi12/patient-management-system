import { toE164 } from './phone.js';

describe('toE164', () => {
  it.each([
    ['+1 (202) 555-0100', '+12025550100'],
    // The bracketed 0 is only dialled inside the UK.
    ['+44 (0)20 7946 0000', '+442079460000'],
    // In Italy the leading 0 is part of the number.
    ['+39 06 6982', '+39066982'],
    ['+923001234567', '+923001234567'],
  ])('stores %s as %s', (value, expected) => {
    expect(toE164(value)).toBe(expected);
  });

  it.each([
    ['no country code', '020 7946 0000'],
    ['too few digits', '+1 202 555'],
    ['an area code that does not exist', '+1 555 010 0001'],
    ['an extension', '+44 20 7946 0000 ext. 5'],
    ['other text', 'call +442079460000'],
  ])('refuses %s', (_, value) => {
    expect(toE164(value)).toBeUndefined();
  });
});
