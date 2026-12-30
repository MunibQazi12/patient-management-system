import { cookies } from 'next/headers';

import type { ApiErrorBody } from './api-error';
import { SESSION_COOKIE } from './session';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const TIMEOUT_MS = 15_000;

export async function callApi(
  path: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error('API unreachable', init.method, withoutQuery(path), error);
    return errorResponse({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'The service is temporarily unavailable. Please try again',
    });
  }
}

export async function forwardToApi(
  request: Request,
  path: string,
): Promise<Response> {
  const rejection = request.method === 'GET' ? null : rejectUnlessJson(request);
  if (rejection) return rejection;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return errorResponse({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Please log in',
    });
  }

  const response = await callApi(path + new URL(request.url).search, {
    method: request.method,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: request.method === 'GET' ? undefined : await request.text(),
  });

  if (response.status === 401) cookieStore.delete(SESSION_COOKIE);

  return new Response(response.body, {
    status: response.status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
    },
  });
}

const withoutQuery = (path: string) => path.split('?')[0];

export function rejectUnlessJson(request: Request): Response | null {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.startsWith('application/json')) return null;
  return errorResponse({
    statusCode: 415,
    code: 'UNSUPPORTED_MEDIA_TYPE',
    message: 'The request must be sent as JSON',
  });
}

function errorResponse(body: ApiErrorBody): Response {
  return Response.json(body, { status: body.statusCode });
}
