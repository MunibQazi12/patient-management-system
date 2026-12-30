import {
  createParamDecorator,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';

import type { Role } from '../generated/prisma/client.js';
import type { AuthUser } from '../users/users.service.js';
import type { AuthenticatedRequest } from './auth.types.js';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

/** Routes need a login by default; this opts one out. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Limits a route to these roles. Without it, any logged-in user may call it. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

/** The logged-in user, as AuthGuard loaded it. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context): AuthUser => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) throw new UnauthorizedException();
    return user;
  },
);
