import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';

import { Public } from './auth.decorators.js';
import type { LoginResult } from './auth.service.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './login.dto.js';
import { LoginThrottlerGuard } from './login-throttler.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(LoginThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  login(@Body() { email, password }: LoginDto): Promise<LoginResult> {
    return this.auth.login(email, password);
  }
}
