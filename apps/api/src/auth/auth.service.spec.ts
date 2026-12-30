import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashSync } from 'bcrypt';

import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

const account = {
  id: 'user-1',
  email: 'admin@example.com',
  role: 'admin',
  passwordHash: hashSync('right-password', 4),
};

describe('AuthService', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  const users = {
    findForLogin: (email: string) =>
      Promise.resolve(email === account.email ? account : null),
  } as unknown as UsersService;
  const service = new AuthService(users, jwt);

  it('returns a token carrying the role, and never the password hash', async () => {
    const result = await service.login(account.email, 'right-password');

    expect(result.user).toEqual({ email: account.email, role: 'admin' });
    expect(jwt.verify(result.token)).toMatchObject({
      sub: 'user-1',
      role: 'admin',
    });
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const expected = new UnauthorizedException('Incorrect email or password');

    await expect(service.login(account.email, 'wrong')).rejects.toThrow(
      expected,
    );
    await expect(
      service.login('nobody@example.com', 'right-password'),
    ).rejects.toThrow(expected);
  });
});
