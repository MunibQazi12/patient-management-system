// The "max" data set checks real number ranges, not just the length.
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

/**
 * "+44 (0)20 7946 0000" becomes "+442079460000". Undefined if it isn't a real
 * number with a country code, or has an extension, which we have no field for.
 */
export function toE164(value: string): string | undefined {
  const phone = parsePhoneNumberFromString(value, { extract: false });
  return phone?.isValid() && !phone.ext ? phone.number : undefined;
}
