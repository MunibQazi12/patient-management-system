import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

export function toE164(value: string): string | undefined {
  const phone = parsePhoneNumberFromString(value, { extract: false });
  return phone?.isValid() && !phone.ext ? phone.number : undefined;
}
