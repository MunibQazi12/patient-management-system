import type { Request } from 'express';

export interface ApiRequest extends Request {
  requestId?: string;
  /** Set by AuthGuard. */
  user?: { id: string };
}
