import { buildSearch } from './patient-search.js';

describe('buildSearch', () => {
  it('adds no conditions when there is nothing to search for', () => {
    expect(buildSearch('')).toEqual([]);
    expect(buildSearch('   ')).toEqual([]);
  });

  it('makes one condition per word', () => {
    expect(buildSearch(' ana   lopez ')).toHaveLength(2);
  });

  it('escapes the characters that LIKE treats as wildcards', () => {
    expect(buildSearch('50%_\\')).toMatchObject([
      {
        OR: expect.arrayContaining([
          { email: { contains: '50\\%\\_\\\\', mode: 'insensitive' } },
        ]) as unknown[],
      },
    ]);
  });

  it('searches phone numbers without punctuation, and only for numbers', () => {
    expect(buildSearch('555-0100')[0]?.OR).toContainEqual({
      phoneNumber: { contains: '5550100' },
    });
    expect(buildSearch('(0)20')[0]?.OR).toContainEqual({
      phoneNumber: { contains: '20' },
    });
    expect(buildSearch('ana1')[0]?.OR).toHaveLength(3);
  });
});
