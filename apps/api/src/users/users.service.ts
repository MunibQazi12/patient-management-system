import { Injectable } from '@nestjs/common';

import type { User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export type AuthUser = Pick<User, 'id' | 'email' | 'role'>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Includes the password hash, so only the login flow should call this. */
  findForLogin(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findAuthUser(id: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true },
    });
  }
}
