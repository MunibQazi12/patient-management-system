import { ApiError, type ApiErrorBody } from './api-error';

const UNREACHABLE: ApiErrorBody = {
  statusCode: 0,
  code: 'NETWORK_ERROR',
  message: "Can't reach the server. Check your connection and try again",
};

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let failure: ApiErrorBody;
  try {
    const response = await fetch(`/api${path}`, {
      ...init,
      headers: { 'content-type': 'application/json' },
    });
    if (response.ok) return (await response.json()) as T;
    failure = await readFailure(response);
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    failure = UNREACHABLE;
  }
  throw new ApiError(failure);
}

async function readFailure(response: Response): Promise<ApiErrorBody> {
  try {
    return (await response.json()) as ApiErrorBody;
  } catch {
    return {
      statusCode: response.status,
      code: 'UNKNOWN',
      message: 'Something went wrong. Please try again',
    };
  }
}
