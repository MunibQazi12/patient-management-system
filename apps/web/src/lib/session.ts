import { cookies } from 'next/headers';
import { z } from 'zod';

export const SESSION_COOKIE = 'session';

const sessionSchema = z.object({
  role: z.enum(['admin', 'user']),
  exp: z.number(),
});

export type Session = z.infer<typeof sessionSchema>;
export type Role = Session['role'];

export function decodeSession(token: string): Session | null {
  try {
    const payload = token.split('.')[1] ?? '';
    const json: unknown = JSON.parse(
      Buffer.from(payload, 'base64url').toString(),
    );
    const session = sessionSchema.parse(json);
    return session.exp * 1000 > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? decodeSession(token) : null;
}
