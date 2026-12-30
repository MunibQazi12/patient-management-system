import type { ApiRequest } from '../common/http/api-request.js';
import type { Role } from '../generated/prisma/client.js';
import type { AuthUser } from '../users/users.service.js';

export interface TokenPayload {
  sub: string;
  /** For the frontend's convenience. The API trusts the database instead. */
  role: Role;
}

export interface AuthenticatedRequest extends ApiRequest {
  user?: AuthUser;
}
