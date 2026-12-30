import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { UsersService } from '../users/users.service.js';
import { IS_PUBLIC } from './auth.decorators.js';
import type { AuthenticatedRequest, TokenPayload } from './auth.types.js';

/** Who is calling? Answers 401 when we can't tell. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { sub } = await this.verify(request.headers.authorization);

    // Looked up on every request, so a removed or demoted user loses access
    // now rather than when the token expires.
    const user = await this.users.findAuthUser(sub);
    if (!user) throw new UnauthorizedException('Invalid or expired token');

    request.user = user;
    return true;
  }

  private async verify(header: string | undefined): Promise<TokenPayload> {
    const [scheme, token] = header?.split(' ') ?? [];
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Missing bearer token');
    }
    try {
      return await this.jwt.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
