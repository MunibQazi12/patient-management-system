import type { Prisma } from '../generated/prisma/client.js';

/** In a LIKE search, % and _ match anything unless escaped. */
const escapeLike = (term: string) => term.replace(/[\\%_]/g, '\\$&');

/** Every word must appear somewhere, so "ana lopez" finds Ana Lopez. */
export function buildSearch(search: string): Prisma.PatientWhereInput[] {
  const terms = search.split(/\s+/).filter(Boolean);

  return terms.map((term) => {
    const match = { contains: escapeLike(term), mode: 'insensitive' } as const;
    const or: Prisma.PatientWhereInput[] = [
      { firstName: match },
      { lastName: match },
      { email: match },
    ];
    // Numbers are stored as +442079460000, so ignore punctuation and the
    // leading 0 of a number written the way it is dialled at home.
    const phone = term.replace(/[().-]/g, '').replace(/^0(?=\d)/, '');
    if (/^\+?\d+$/.test(phone)) or.push({ phoneNumber: { contains: phone } });
    return { OR: or };
  });
}
