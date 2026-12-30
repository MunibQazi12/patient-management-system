import { cookies } from 'next/headers';

import { callApi, rejectUnlessJson } from '@/lib/api-server';
import { decodeSession, SESSION_COOKIE } from '@/lib/session';

export async function POST(request: Request): Promise<Response> {
  const rejection = rejectUnlessJson(request);
  if (rejection) return rejection;

  const response = await callApi('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: await request.text(),
  });
  if (!response.ok) return response;

  const { token, user } = (await response.json()) as {
    token: string;
    user: { email: string; role: string };
  };

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: new Date((decodeSession(token)?.exp ?? 0) * 1000),
  });

  return Response.json({ user });
}
