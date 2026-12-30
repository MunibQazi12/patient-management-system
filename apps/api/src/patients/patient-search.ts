import type { Prisma } from '../generated/prisma/client.js';

const escapeLike = (term: string) => term.replace(/[\\%_]/g, '\\$&');

export function buildSearch(search: string): Prisma.PatientWhereInput[] {
  const terms = search.split(/\s+/).filter(Boolean);

  return terms.map((term) => {
    const match = { contains: escapeLike(term), mode: 'insensitive' } as const;
    const or: Prisma.PatientWhereInput[] = [
      { firstName: match },
      { lastName: match },
      { email: match },
    ];
    const phone = term.replace(/[().-]/g, '').replace(/^0(?=\d)/, '');
    if (/^\+?\d+$/.test(phone)) or.push({ phoneNumber: { contains: phone } });
    return { OR: or };
  });
}
