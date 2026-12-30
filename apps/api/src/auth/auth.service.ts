import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcrypt';

import type { AuthUser } from '../users/users.service.js';
import { UsersService } from '../users/users.service.js';
import type { TokenPayload } from './auth.types.js';

/** Matches no account. Compared against when the email is unknown. */
const DUMMY_HASH =
  '$2b$12$/lMamjqRZ8SG2KU98llezuJkq6Av4ukQxJcKinePNXvFlnAAiXrq2';

export interface LoginResult {
  token: string;
  user: Pick<AuthUser, 'email' | 'role'>;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<LoginResult> {
    const user = await this.users.findForLogin(email);

    // Always compare, so response time doesn't reveal which emails exist.
    const matches = await compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !matches) {
      throw new UnauthorizedException('Incorrect email or password');
    }

    const payload: TokenPayload = { sub: user.id, role: user.role };
    return {
      token: await this.jwt.signAsync(payload),
      user: { email: user.email, role: user.role },
    };
  }
}
