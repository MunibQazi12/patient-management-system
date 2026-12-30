export interface Env {
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_TTL_SECONDS: number;
  PORT: number;
  CHAOS_FAILURE_RATE: number;
  CHAOS_MAX_DELAY_MS: number;
}

/** Stops the app at startup if it is misconfigured, not on the first request. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const { DATABASE_URL, JWT_SECRET } = raw;

  if (typeof DATABASE_URL !== 'string' || DATABASE_URL === '') {
    throw new Error('DATABASE_URL is required');
  }
  if (typeof JWT_SECRET !== 'string' || JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters');
  }
  // The value in .env.example is public, so anyone could sign tokens with it.
  if (raw.NODE_ENV === 'production' && JWT_SECRET.startsWith('local-')) {
    throw new Error('JWT_SECRET is still the example value');
  }

  const number = (
    name: keyof Env,
    fallback: number,
    min: number,
    max: number,
  ) => {
    const value = Number(raw[name] ?? fallback);
    if (!(value >= min && value <= max)) {
      throw new Error(
        `${name} must be a number from ${String(min)} to ${String(max)}`,
      );
    }
    return value;
  };

  return {
    DATABASE_URL,
    JWT_SECRET,
    JWT_TTL_SECONDS: Math.floor(number('JWT_TTL_SECONDS', 3600, 1, 86_400)),
    PORT: number('PORT', 4000, 0, 65_535),
    // Off unless asked for, so a real deployment can't inherit it by accident.
    CHAOS_FAILURE_RATE: number('CHAOS_FAILURE_RATE', 0, 0, 1),
    CHAOS_MAX_DELAY_MS: number('CHAOS_MAX_DELAY_MS', 0, 0, 10_000),
  };
}
