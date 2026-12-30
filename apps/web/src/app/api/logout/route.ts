import { cookies } from 'next/headers';

import { rejectUnlessJson } from '@/lib/api-server';
import { SESSION_COOKIE } from '@/lib/session';

export async function POST(request: Request): Promise<Response> {
  const rejection = rejectUnlessJson(request);
  if (rejection) return rejection;

  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
