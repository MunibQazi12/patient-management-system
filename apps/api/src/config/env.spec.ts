import { validateEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgresql://localhost/db',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('leaves simulated failures off unless they are asked for', () => {
    expect(validateEnv(valid)).toMatchObject({
      CHAOS_FAILURE_RATE: 0,
      CHAOS_MAX_DELAY_MS: 0,
    });
  });

  it('refuses the example secret in production', () => {
    const example = { ...valid, JWT_SECRET: `local-${'x'.repeat(32)}` };

    expect(() => validateEnv(example)).not.toThrow();
    expect(() => validateEnv({ ...example, NODE_ENV: 'production' })).toThrow(
      'JWT_SECRET',
    );
  });

  it.each([
    ['DATABASE_URL', ''],
    ['JWT_SECRET', 'too-short'],
    ['JWT_TTL_SECONDS', '0'],
    ['PORT', 'http'],
    ['CHAOS_FAILURE_RATE', '10'],
  ])('refuses to start when %s is "%s"', (name, value) => {
    expect(() => validateEnv({ ...valid, [name]: value })).toThrow(name);
  });
});
