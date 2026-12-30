import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { z } from 'zod';

const EARLIEST_BIRTH_DATE = '1900-01-01';

export const birthDateLimits = () => ({
  min: EARLIEST_BIRTH_DATE,
  max: new Date().toLocaleDateString('sv-SE'),
});

const name = (missing: string) =>
  z.string().trim().min(1, missing).max(100, 'Use 100 characters or fewer');

function isPhoneNumber(value: string): boolean {
  const phone = parsePhoneNumberFromString(value, { extract: false });
  return Boolean(phone?.isValid() && !phone.ext);
}

function isBirthDate(value: string): boolean {
  const { min, max } = birthDateLimits();
  return value >= min && value <= max;
}

export const patientSchema = z.object({
  firstName: name('Enter a first name'),
  lastName: name('Enter a last name'),
  email: z
    .string()
    .trim()
    .max(254, 'Use 254 characters or fewer')
    .pipe(z.email('Enter a valid email address')),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      isPhoneNumber,
      'Enter a valid number with its country code, such as +44 20 7946 0000',
    ),
  dob: z
    .string()
    .refine(isBirthDate, 'Enter a date of birth from 1900 to today'),
});
